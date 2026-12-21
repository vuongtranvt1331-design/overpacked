// Miniatures on the driving map. All dimensions are local to the lot.
// The frontage faces +Z. No scenery is placed in the central approach.
const {PI,atan2,hypot,cos,sin}=Math;
const pair=[-1,1],navy=0x19304a,ivory=0xfff0ce,ice=0xe7faf3,gold=0xffba2e,
  red=0xd74834,terracotta=0xe6643f,teal=0x157f78,indigo=0x354675,
  aqua=0x60ccdf,blue=0x2988bb,sky=0x94e4e5,pine=0x247456,cedar=0x89503d;

export function facade(g,id){
  // Set back each structure just enough for any eaves or canopy to end
  // before the driveway. The separate porch furniture stays on the lawn.
  const inset=[0,.226,.648,.006,.611,.072,.475,.426,.713,.058,.338][id];
  const b=(t,x,y,z,...size)=>g.b(t,x,y,z-inset,...size);
  const c=(t,x,y,z,...size)=>g.c(t,x,y,z-inset,...size);
  const o=(t,x,y,z,...size)=>g.o(t,x,y,z-inset,...size);
  function shell(x,w,h,tint,trim,d=4.58,z=2.42-d/2){
    b(tint,x,h/2,z,w,h,d);
    b(trim,x,.154,z,w+.085,.308,d+.089);
    b(trim,x,h-.129,z,w+.097,.203,d+.093);
  }
  // Gable ridge along Z, or along X for a broad street-facing pitch.
  function roof(x,z,y,w,d,rise,color,edge,face,ridgeX=false){
    const span=ridgeX?d:w,len=ridgeX?w:d,r=span*.5+.26;
    const angle=atan2(rise,r),slope=hypot(r,rise);
    for(let j=0;j<6;j++){
      const gap=span*(1-(j+.38)/6);
      b(face,x,y+rise*(j+.45)/6,z,ridgeX?w:gap,rise/6+.03,ridgeX?gap:d)
    }
    for(const s of pair){
      const X=x+(ridgeX?0:s*r/2),Z=z+(ridgeX?s*r/2:0);
      const rx=ridgeX?s*angle:0,rz=ridgeX?0:-s*angle;
      b(color,X,y+rise/2+.029,Z,ridgeX?len+.55:slope+.045,.183,ridgeX?slope+.045:len+.55,0,rx,rz);
      b(edge,x+(ridgeX?0:s*r),y+.024,z+(ridgeX?s*r:0),ridgeX?len+.59:.153,.195,ridgeX?.153:len+.59);
      // Raised seams and the front fascia make the pitch readable from above.
      for(let i=-2;i<=2;i++)
        b(edge,X+(ridgeX?i*w/5:0),y+rise/2+.126,Z+(ridgeX?0:i*d/5),
          ridgeX?.049:slope,.033,ridgeX?slope:.049,0,rx,rz);
      if(!ridgeX)b(edge,X,y+rise/2,z+len/2+.282,slope+.1,.201,.098,0,0,rz)
    }
    b(edge,x,y+rise+.132,z,ridgeX?len+.65:.192,.159,ridgeX?.192:len+.65)
  }
  function flat(x,z,y,w,d,color,lip){
    b(lip,x,y,z,w+.282,.211,d+.25);
    b(color,x,y+.11,z,w,.148,d);
    for(const s of pair){
      b(lip,x+s*(w/2-.068),y+.216,z,.142,.239,d);
      b(lip,x,y+.216,z+s*(d/2-.061),w,.239,.139)
    }
  }
  function pane(x,y,w,h,trim=navy,z=2.42,warm=false){
    b(trim,x,y,z+.046,w+.18,h+.174,.106);
    b(warm?0xffc958:0x397b99,x,y,z+.102,w,h,.044);
    b(warm?0xffe291:aqua,x,y+.073*h,z+.123,w-.037,h*.79,.028);
    b(warm?ivory:0xc5f4f2,x-w*.233,y+h*.036,z+.144,w*.079,h*.54,.02,0,0,-.419);
    b(trim,x,y,z+.157,.083,h+.027,.062);
    b(ivory,x,y-h/2-.101,z+.109,w+.282,.143,.21)
  }
  function door(x,tint,trim=navy,z=2.42){
    b(trim,x,1.035,z+.034,1.424,2.07,.124);
    b(tint,x,.963,z+.114,1.161,1.927,.105);
    b(trim,x,1.324,z+.175,.886,.844,.043);
    b(sky,x,1.324,z+.208,.761,.735,.026);
    b(trim,x,.42,z+.176,.806,.041,.025);
    o(gold,x+.381,.829,z+.203,.092,.092,.068)
  }
  function awning(x,y,z,w,n,colors){
    for(let i=0;i<n;i++){
      const X=x+((i+.5)/n-.5)*w,tone=colors[i%colors.length];
      b(tone,X,y,z+.377,w/n,.131,.951,0,.278);
      b(tone,X,y-.219,z+.816,w/n,.277,.095)
    }
  }
  function flower(x,z,hue,base=cedar){
    c(base,x,.268,z,.293,.536,.377,8);
    c(ivory,x,.487,z,.388,.072,.388,8);
    o(pine,x,.681,z,.443,.351,.371);
    for(let i=0;i<3;i++)o(hue,x+.228*cos(i*2.094),.91,z+.179*sin(i*2.094),.114,.118,.103)
  }
  function lamp(x,y,z,tone){
    c(navy,x,y+.281,z,.061,.271,.061,8);
    o(tone,x,y,z,.24,.292,.237);
    c(gold,x,y-.292,z,.076,.158,.061,8);
  }
  function shutter(x,y,w,h,tint,frame=navy){
    b(frame,x,y,2.466,w+.228,2*y,.126);
    b(tint,x,y,2.537,w,h,.061);
    for(let i=1;i<6;i++)b(frame,x,y-h/2+h*i/6,2.577,w,.036,.022);
    b(ivory,x,y-h*.326,2.587,.526,.084,.064)
  }
  function seat(x,z,paint){
    b(paint,x,.482,z,1.374,.122,.506);
    b(paint,x,.865,z-.193,1.368,.319,.114);
    for(const s of pair)b(navy,x+s*.477,.307,z,.127,.615,.442)
  }
  switch(id){
    case 1:{ // Sunrise cottage, projecting entry and chimney
      shell(0,6.52,2.757,0xffdaa2,teal);
      roof(0,.13,2.767,6.52,4.58,1.162,terracotta,0xb5422c,0xffd091,true);
      b(cedar,-2.32,3.56,-.872,.695,1.889,.675);
      b(0x9b3e31,-2.32,4.474,-.872,.864,.227,.824);
      b(navy,-2.32,4.592,-.872,.561,.02,.529);
      b(ivory,0,1.285,2.117,2.14,2.57,.862);
      roof(0,2.124,2.478,2.14,.847,.691,teal,0x155259,ivory);
      door(0,gold,teal,2.551);
      for(const s of pair){
        pane(s*2.126,1.52,1.318,1.177,teal);
        for(const k of pair)b(teal,s*2.126+.871*k,1.534,2.491,.239,1.344,.097);
        flower(s*2.63,3.056,s>0?red:gold)
      }
      break
    }
    case 2:{ // Blue laundry, sun terrace and water tank
      shell(0,6.858,2.61,0xffdb73,blue);
      flat(0,.129,2.71,6.86,4.58,0x87d8da,ice);
      b(0x58b8df,-1.601,3.746,-.56,3.368,1.691,2.863);
      flat(-1.601,-.56,4.606,3.368,2.863,0xa2e1f6,ice);
      pane(-1.601,3.754,2.609,1,navy,.873);
      c(navy,1.774,3.035,-.722,.961,.199);
      c(blue,1.774,3.645,-.722,.884,1.22);
      for(const y of [3.239,4.068])c(ice,1.774,y,-.722,.899,.092);
      c(navy,1.774,4.295,-.722,.902,.13,.672);
      for(const k of pair)b(navy,2.814*k,3.41,1.916,.075,1.153,.076);
      b(navy,0,3.94,1.916,5.718,.057,.064);
      for(let j=-3;j<=3;j++){
        const tint=[red,ivory,blue,gold][(j+3)%4];
        b(tint,.713*j,3.58,1.939,.591,.696,.076,0,0,j*.03);
        b(ice,.713*j,3.384,1.984,.492,.047,.018)
      }
      for(const x of [-2.504,-1.104]){
        b(ice,x,1.219,2.451,1.25,1.533,.187);
        o(navy,x,1.119,2.576,.515,.515,.079);o(aqua,x,1.119,2.63,.372,.372,.083);
        o(red,x-.347,1.809,2.609,.079,.079,.048)
      }
      door(.684,blue);pane(2.455,1.391,1.171,1.098);
      awning(-1.792,2.373,2.461,3.125,7,[blue,ice]);
      flower(3.434,3.162,gold,blue);
      break
    }
    case 3:{ // Motor shop with chequered fascia and a roof-mounted tyre
      shell(-1.152,4.73,3.139,0x5c788d,navy);
      flat(-1.152,.13,3.193,4.73,4.58,0x6f8996,navy);
      shell(2.364,2.3,2.729,0xff9738,navy);
      flat(2.364,.13,2.785,2.3,4.58,teal,navy);
      shutter(-1.138,1.239,3.715,2.403,0xaccbd3);
      for(let i=0;i<12;i++)for(let j=0;j<2;j++)b((i+j)%2?ivory:navy,-3.256+i*.384,2.699+j*.235,2.505,.384,.235,.144);
      door(2.34,red);
      c(navy,-1.207,3.831,.048,1.341,.788,1.341,20);
      c(gold,-1.207,4.218,.048,.923,.074,.923,20);
      c(navy,-1.207,4.271,.048,.731,.046,.731,20);
      for(let j=0;j<6;j++){
        const a=j*PI/3;
        b(ice,-1.207+.451*sin(a),4.302,.048+.451*cos(a),.127,.044,.482,a);
        b(0x3a4654,-1.207+1.341*sin(a),3.828,.048+1.341*cos(a),.232,.721,.068,a)
      }
      c(gold,-1.207,4.314,.048,.312,.097);
      for(const k of pair){
        const x=k*2.887;
        c(navy,x,.082,3.268,.327,.164,.327,8);c(terracotta,x,.522,3.268,.275,.841,.047,8);
        c(ice,x,.548,3.268,.161,.14,.124,8)
      }
      break
    }
    case 4:{ // Sidewalk café with a striped awning and a ceramic cup
      shell(0,6.821,3.762,0xf08768,0x954034);
      flat(0,.13,3.757,6.821,4.58,0x9a5849,ivory);
      for(const k of pair){
        pane(k*2.066,1.157,1.74,1.565,0x763340,2.42,true);
        pane(k*2.125,3.077,1.402,.663,0x874334,2.42,true);
        const x=k*3.61;
        c(navy,x,.459,3.196,.101,.856,0.101,8);
        c(ivory,x,.904,3.196,.593,.137,.593,14);
        c(red,x,.393,3.938,.314,.681,.314,9);
      }
      door(0,red);awning(0,2.402,2.421,6.791,13,[red,ivory]);
      c(0x712f2b,0,3.998,.386,1.463,.123,1.463,20);
      c(0xffe6bb,0,4.068,.386,1.307,.093,1.307,20);
      c(ivory,0,4.571,.386,.673,.958,1.017,20);
      c(0x6d3526,0,5.06,.386,.896,.027,.896,20);
      c(0xc48b59,0,5.08,.386,.709,.015,.709,20);
      for(const k of pair){
        o(ivory,.176*k,5.101,.374,.241,.021,.291);
        b(ivory,1.099,4.654+.264*k,.386,.539,.139,.242)
      }
      b(ivory,1.312,4.654,.386,.159,.603,.225);
      b(ivory,0,5.108,.579,.366,.019,.366,PI/4);
      break
    }
    case 5:{ // Glazed garden pavilion
      shell(-1.154,4.736,2.548,sky,pine);
      roof(-1.154,.13,2.544,4.736,4.58,1.461,0x73d9d2,pine,sky);
      for(let i=-2;i<=2;i++){
        b(pine,-1.154+i*1.103,1.312,2.473,.094,2.418,.104);
        b(pine,-3.548,1.312,.141+i*1.079,.096,2.418,.104)
      }
      for(const y of [.701,1.829])b(pine,-1.154,y,2.467,4.729,.112,.116);
      shell(2.28,2.126,2.234,0xffbd5f,pine);
      roof(2.28,.13,2.227,2.126,4.58,.65,0x248c77,pine,0xffdd92);
      pane(2.275,1.305,1.347,.912,pine);
      door(-1.154,0x42b668,pine,2.489);
      for(const k of pair){
        flower(2.481*k,3.229,0xf274a2);
        flower(3.464*k,3.715,gold);
        for(let j=0;j<3;j++)o(j%2?0x72c958:0x44b059,4.01*k,.63,.449+j*.674,.439,.63,.516)
      }
      break
    }
    case 6:{ // Two-tier lantern house
      const plum=0x783657,clay=0xad4754;
      shell(0,6.783,2.482,0xffab69,plum);
      roof(0,.13,2.462,6.783,4.58,.944,clay,plum,0xffb864,true);
      b(0xffcb80,0,3.38,-.128,4.368,.973,2.448);
      roof(0,-.128,3.796,4.368,2.448,.751,plum,0x4d254a,0xffdf84,true);
      door(0,plum,cedar);
      for(const k of pair){
        pane(2.086*k,1.246,1.884,1.326,plum,2.42,true);
        for(let j=-1;j<=1;j++)b(cedar,2.086*k+j*.46,1.24,2.601,.072,1.399,.056);
        b(plum,3.198*k,1.248,2.507,.181,2.496,.187);
        b(gold,2.492*k,4.723,-.128,.581,.126,.147,0,0,k*.478);
      }
      b(plum,0,2.465,2.882,7.41,.172,.155);
      for(let j=-3;j<=3;j++)lamp(.993*j,2.074,2.915,j%2?0xff583d:gold);
      break
    }
    case 7:{ // Print shop, three staggered colour separations
      const magenta=0xf44384,cyan=0x13bbc8;
      shell(0,6.72,2.737,0xfde5af,navy);
      flat(0,.131,2.739,6.72,4.58,cyan,navy);
      const hues=[cyan,magenta,0xffce35];
      for(let i=0;i<3;i++){
        const x=(i-1)*2.098,h=[1.052,1.649,.732][i],z=-.291+i*.32;
        b(hues[i],x,2.916+h/2,z,2.035,h,3.218);
        b(navy,x,2.924+h,z,2.093,.127,3.273);
        b(ice,x,3.004+h,z,1.791,.055,2.962);
        c(hues[i],x,3.078+h,z,.692,.128,.692,20);
        for(const k of pair)b(navy,x,3.06+h,z+k*1.088,1.132,.044,.074)
      }
      door(0,magenta);for(const k of pair)pane(k*2.051,1.31,1.773,1.417);
      b(navy,0,2.412,2.74,6.803,.245,.688);
      for(let i=0;i<12;i++)b(hues[i%3],(i-5.5)*.544,2.426,3.095,.487,.151,.028);
      flower(3.102,3.099,magenta,cyan);flower(-3.102,3.099,gold,magenta);
      break
    }
    case 8:{ // Red station with a brass clock
      const brick=0xb54233,slate=0x255263;
      shell(0,7.014,2.65,brick,0x753838);
      roof(0,.13,2.639,7.014,4.58,1.083,teal,slate,brick,true);
      b(0xd95a3c,0,2.177,1.25,2.015,4.354,2.502);
      b(ivory,0,4.293,1.25,2.143,.173,2.612);
      c(slate,0,4.851,1.25,1.478,1.038,.329,8);
      c(gold,0,5.375,1.25,.249,.132,.113,8);
      door(0,teal,navy,2.514);
      o(navy,0,3.318,2.568,.796,.796,.13);
      o(gold,0,3.318,2.649,.69,.69,.09);
      o(ivory,0,3.318,2.701,.589,.589,.074);
      b(navy,-.085,3.464,2.781,.071,.411,.032,0,0,.613);
      b(navy,.193,3.469,2.795,.059,.551,.033,0,0,-.939);
      o(red,0,3.318,2.819,.089,.089,.035);
      for(const k of pair){
        pane(2.266*k,1.284,1.837,1.44,ivory);
        b(ivory,k*3.362,1.219,2.932,.147,2.437,.178);
        b(slate,k*2.246,2.304,2.786,2.544,.151,1.149,0,.155);
        seat(k*2.869,3.558,cedar);
      }
      break
    }
    case 9:{ // Sawtooth warehouse and parcel stack
      const iron=0x355566,sand=0xc78b47;
      shell(0,6.926,2.854,0xb2b8a6,iron);
      for(let j=0;j<3;j++){
        const x=(j-1)*2.316;
        for(let k=0;k<5;k++)
          b(iron,x+.226*k,2.89+k*.186,.118,2.263-k*.448,.224,4.557);
        b(0x58778a,x,3.326,.139,2.552,.191,4.918,0,0,.396);
        b(aqua,x+1.135,3.27,.098,.106,.756,4.504);
        for(let i=-1;i<=1;i++)b(iron,x,3.427,.127+i*1.458,2.526,.053,.065,0,0,.396)
      }
      shutter(-.709,1.237,4.512,2.366,sand,iron);door(2.485,gold,iron);
      for(const k of pair){
        const x=-.709+k*2.314;
        for(let j=0;j<6;j++)b(j%2?gold:navy,x,.145+j*.267,2.639,.207,.278,.216);
      }
      for(const [x,y,z]of [[-3.967,0,2.698],[-2.841,0,2.692],[-3.541,1.004,2.701],[3.82,0,2.705]]){
        b(sand,x,y+.505,z,1.103,1.011,1.068);
        b(0xf1bb73,x,y+.51,z,.206,1.02,1.08);
        b(ivory,x+.278,y+.593,z+.546,.329,.247,.028)
      }
      break
    }
    case 10:{ // Festival hall, moon medallion and pavilion roof
      const violet=0x58478d,sapphire=0x293563;
      shell(0,6.942,2.721,violet,sapphire);
      for(const k of pair){
        b(sapphire,2.343*k,2.799,.093,2.789,.215,5.13);
        c(teal,2.343*k,3.243,.127,1.796,.91,.797,8);
        c(gold,2.343*k,3.696,.127,.839,.103,.811,8);
        pane(k*2.346,1.45,1.546,1.327,sapphire,2.42,true);
        for(const j of pair)b(gold,k*2.346+j*.981,1.321,2.475,.091,2.641,.143);
        for(let i=0;i<3;i++)lamp(k*(1.615+.735*i),2.397,2.787,i===1?gold:0xff6384);
        flower(k*3.186,3.628,0xff7997,indigo)
      }
      b(0x40356c,0,2.064,.388,2.66,4.128,4.179);
      b(gold,0,3.916,.391,2.759,.137,4.194);
      c(sapphire,0,4.096,.371,2.243,.221,2.19,8);
      c(0x7062b1,0,4.65,.371,2.176,.909,.301,8);
      c(gold,0,5.208,.371,.214,.421,.057,8);
      door(0,0xbb496f,gold,2.515);
      o(gold,0,3.03,2.579,.671,.68,.071);
      o(0x40356c,.164,3.161,2.627,.531,.527,.051);
      b(gold,.268,3.071,2.697,.218,.238,.051,0,0,PI*.25);
      for(const k of pair)b(ivory,.884*k,3.229,2.543,.116,.112,.055,0,0,PI*.25);
      break
    }
  }
  if(id===5)return;
  const halfWidth=[0,3.26,3.429,3.51,3.411,0,3.392,3.36,3.507,3.463,3.471][id];
  for(const side of pair)for(const k of pair){
    const x=side*halfWidth,z=k*.977+.042;
    b(navy,x+side*.033,1.462,z,.092,1.106,1.138);
    b([4,6,10].includes(id)?gold:aqua,x+side*.086,1.462,z,.026,.916,.968);
    b(navy,x+side*.105,1.462,z,.042,.957,.076);
    b(ivory,x+side*.072,.911,z,.181,.093,1.213)
  }
}
