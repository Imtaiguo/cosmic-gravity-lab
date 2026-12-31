// Smoothly transition the camera center to a target, then follow its exact
// simulated position without introducing steady-state tracking lag.
const vector = value => ({x:value.x,y:value.y,z:value.z??0});
const finiteVector = value => value && [value.x,value.y,value.z??0].every(Number.isFinite);
const positive = value => Number.isFinite(value) && value > 0;

export class TargetFollowController {
  constructor({positionRate=4.2,distanceRate=2.4}={}) {
    this.positionRate=positionRate;
    this.distanceRate=distanceRate;
    this.targetId=null;
    this.offset={x:0,y:0,z:0};
    this.currentTarget={x:0,y:0,z:0};
    this.currentDistance=55;
    this.desiredDistance=55;
    this.distanceSettled=true;
  }

  get activeTargetId() { return this.targetId; }

  lock(body,currentTarget,currentDistance,desiredDistance) {
    if (!body?.id || !finiteVector(body) || !finiteVector(currentTarget)) {
      throw new TypeError('A target body and finite camera position are required');
    }
    if (!positive(currentDistance) || !positive(desiredDistance)) {
      throw new RangeError('Camera distances must be positive finite numbers');
    }
    const position=vector(body);
    this.targetId=body.id;
    this.currentTarget=vector(currentTarget);
    this.offset={
      x:this.currentTarget.x-position.x,
      y:this.currentTarget.y-position.y,
      z:this.currentTarget.z-position.z
    };
    this.currentDistance=currentDistance;
    this.desiredDistance=desiredDistance;
    this.distanceSettled=Math.abs(Math.log(desiredDistance/currentDistance))<0.002;
    if(this.distanceSettled)this.currentDistance=desiredDistance;
  }

  update(bodies,elapsedSeconds) {
    if(!this.targetId)return null;
    const body=bodies.find(item=>item.id===this.targetId);
    if(!body) {
      const state={lost:true,target:vector(this.currentTarget),distance:this.currentDistance};
      this.clear();
      return state;
    }
    const elapsed=Math.max(0,Number.isFinite(elapsedSeconds)?elapsedSeconds:0);
    const positionDecay=Math.exp(-this.positionRate*elapsed);
    this.offset.x*=positionDecay;
    this.offset.y*=positionDecay;
    this.offset.z*=positionDecay;
    this.currentTarget={
      x:body.x+this.offset.x,
      y:body.y+this.offset.y,
      z:(body.z??0)+this.offset.z
    };
    if(!this.distanceSettled) {
      const decay=Math.exp(-this.distanceRate*elapsed);
      const remaining=Math.log(this.desiredDistance/this.currentDistance)*decay;
      this.currentDistance=this.desiredDistance/Math.exp(remaining);
      if(Math.abs(remaining)<0.002) {
        this.currentDistance=this.desiredDistance;
        this.distanceSettled=true;
      }
    }
    return {lost:false,target:vector(this.currentTarget),distance:this.currentDistance};
  }

  setDistance(distance) {
    if(!positive(distance))return;
    this.currentDistance=distance;
    this.desiredDistance=distance;
    this.distanceSettled=true;
  }

  clear() {
    const state={targetId:this.targetId,target:vector(this.currentTarget),distance:this.currentDistance};
    this.targetId=null;
    this.offset={x:0,y:0,z:0};
    this.distanceSettled=true;
    return state;
  }

  snapshot() {
    return {
      targetId:this.targetId,
      offset:vector(this.offset),
      currentTarget:vector(this.currentTarget),
      currentDistance:this.currentDistance,
      desiredDistance:this.desiredDistance,
      distanceSettled:this.distanceSettled
    };
  }

  restore(state) {
    if(!state || !state.targetId || !finiteVector(state.offset) ||
      !finiteVector(state.currentTarget) || !positive(state.currentDistance) ||
      !positive(state.desiredDistance)) {
      this.clear();
      return;
    }
    this.targetId=state.targetId;
    this.offset=vector(state.offset);
    this.currentTarget=vector(state.currentTarget);
    this.currentDistance=state.currentDistance;
    this.desiredDistance=state.desiredDistance;
    this.distanceSettled=Boolean(state.distanceSettled);
  }
}
