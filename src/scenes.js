const body=(id,name,mass,x,y,vx,vy,radius,color,type='planet')=>({id,name,mass,x,y,vx,vy,radius,color,type});
export const scenes={
binary:{name:'双星系统',description:'两颗恒星围绕共同质心运行。',G:1,softening:1.2,bodies:[body('a','天狼 A',1200,-95,0,0,-1.7,13,'#f7c66b','star'),body('b','天狼 B',1200,95,0,0,1.7,13,'#8ecbff','star')]},
solar:{name:'太阳系',description:'太阳与八大行星 · 按所选日期计算轨道位置和速度。',G:4*Math.PI*Math.PI,softening:1e-5,bodies:[]},
three:{name:'三体问题',description:'三个质量相近的天体，初始条件微小变化也可能改变长期轨道。',G:1,softening:2,bodies:[body('a','天体 A',1000,-115,-45,.8,-1.15,11,'#ffcf70'),body('b','天体 B',1000,115,-45,.8,1.15,11,'#8ecbff'),body('c','天体 C',1000,0,125,-1.6,0,11,'#d9a5ff')]},
cluster:{name:'随机星团',description:'一组相互吸引的恒星，观察引力如何重塑星团。',G:.65,softening:4,bodies:Array.from({length:18},(_,i)=>{const a=i*2.399,r=45+(i%6)*28;return body('s'+i,'恒星 '+(i+1),80+(i%4)*30,Math.cos(a)*r,Math.sin(a)*r,-Math.sin(a)*.8,Math.cos(a)*.8,4+i%3,['#ffd166','#8ecbff','#d9a5ff','#ff9b85'][i%4],'star')})},
kepler:{name:'开普勒第一定律',description:'改变初始速度和方向，观察双体引力下的轨道形状。',G:4*Math.PI*Math.PI,softening:0,bodies:[]},
kepler2:{name:'开普勒第二定律',description:'比较行星在等时间间隔内扫过的面积，验证面积速度保持恒定。',G:4*Math.PI*Math.PI,softening:0,bodies:[]},
kepler3:{name:'开普勒第三定律',description:'改变轨道半长轴与中心天体质量，定量验证公转周期平方与半长轴立方的关系。',G:4*Math.PI*Math.PI,softening:0,bodies:[]},
escape:{name:'逃逸速度实验',description:'改变中心天体质量、初始距离与速度，寻找引力束缚与逃逸的临界边界。',G:4*Math.PI*Math.PI,softening:0,bodies:[]},
circular:{name:'圆轨道速度实验',description:'改变中心天体质量、轨道半径与初始速度，研究稳定圆轨道的形成条件。',G:4*Math.PI*Math.PI,softening:0,bodies:[]}
};