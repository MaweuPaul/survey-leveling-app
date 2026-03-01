const fs = require('fs');

function toDegrees(radians) {
  return radians * (180 / Math.PI);
}

function normalizeAngle(angle) {
  let A = angle % 360;
  if (A < 0) A += 360;
  return A;
}

function computeAzimuthAndDistance(E1, N1, E2, N2) {
  const dE = E2 - E1;
  const dN = N2 - N1;
  const dist = Math.sqrt(dE * dE + dN * dN);
  let az = toDegrees(Math.atan2(dE, dN));
  az = normalizeAngle(az);
  return { dist, az };
}

// 1. Nairobi Closed (20 points, circle)
function generateClosedTraverse() {
  const numPts = 20;
  const R = 800; // 800m radius
  const cE = 257600;
  const cN = 9857000;
  const pts = [];

  for (let i = 0; i < numPts; i++) {
    const ang = (i / numPts) * 2 * Math.PI;
    pts.push({
      name: `S${i + 1}`,
      e: cE + R * Math.cos(ang),
      n: cN + R * Math.sin(ang)
    });
  }

  const stations = [];
  const observations = [];

  for (let i = 0; i < numPts; i++) {
    const isControl = i === 0 || i === numPts - 1; // Start and End are controls
    stations.push({
      stationName: pts[i].name,
      stationType: isControl ? 'control' : 'traverse',
      easting: i === 0 ? pts[i].e.toFixed(3) : i === numPts - 1 ? pts[i].e.toFixed(3) : '',
      northing: i === 0 ? pts[i].n.toFixed(3) : i === numPts - 1 ? pts[i].n.toFixed(3) : '',
      elevation: 1620,
      instrumentHeight: 1.5,
      isKnownPoint: isControl,
      remarks: ''
    });
  }

  // Add the final End Control logic:
  // For a closed traverse starting at S1 and ending at S20, observations go S1->S2, ..., S19->S20
  for (let i = 0; i < numPts - 1; i++) {
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p0 = i === 0 ? null : pts[i - 1];

    const { dist, az } = computeAzimuthAndDistance(p1.e, p1.n, p2.e, p2.n);
    let horizAngle = 0;

    if (i === 0) {
      // First leg, supply azimuth directly
      horizAngle = 0;
    } else {
      // Internal angle calculation
      const { az: prevAz } = computeAzimuthAndDistance(p0.e, p0.n, p1.e, p1.n);
      const backAz = normalizeAngle(prevAz + 180);
      horizAngle = normalizeAngle(az - backAz);
    }

    observations.push({
      fromStation: p1.name,
      toStation: p2.name,
      horizontalAngle: i === 0 ? 0 : Number(horizAngle.toFixed(4)),
      azimuth: i === 0 ? Number(az.toFixed(4)) : '',
      horizontalDistance: Number(dist.toFixed(3)),
      slopeDistance: '',
      zenithAngle: '',
      targetHeight: 1.5,
      remarks: ''
    });
  }

  return { stations, observations };
}

// 2. Mombasa Loop (20 points, rectangle perimeter)
function generateLoopTraverse() {
  const numPts = 20;
  // 5 points per side = 4 sides
  const startE = 574170;
  const startN = 9553030;
  const sideLength = 2000; // 2km side
  const step = sideLength / 5; // 400m
  const pts = [];
  
  // Bottom edge (E increase)
  for(let i=0; i<5; i++) pts.push({e: startE + i*step, n: startN});
  // Right edge (N increase)
  for(let i=0; i<5; i++) pts.push({e: startE + sideLength, n: startN + i*step});
  // Top edge (E decrease)
  for(let i=0; i<5; i++) pts.push({e: startE + sideLength - i*step, n: startN + sideLength});
  // Left edge (N decrease)
  for(let i=0; i<5; i++) pts.push({e: startE, n: startN + sideLength - i*step});

  pts.forEach((p, i) => p.name = `M${i+1}`);

  const stations = [];
  const observations = [];

  for (let i = 0; i < numPts; i++) {
    stations.push({
      stationName: pts[i].name,
      stationType: i === 0 ? 'control' : 'traverse',
      easting: i === 0 ? pts[i].e.toFixed(3) : '',
      northing: i === 0 ? pts[i].n.toFixed(3) : '',
      elevation: 15,
      instrumentHeight: 1.5,
      isKnownPoint: i === 0,
      remarks: ''
    });
  }

  for (let i = 0; i < numPts; i++) {
    const p1 = pts[i];
    const p2 = pts[(i + 1) % numPts];
    const p0 = pts[(i - 1 + numPts) % numPts]; // For first point of loop, back sight is last point

    const { dist, az } = computeAzimuthAndDistance(p1.e, p1.n, p2.e, p2.n);
    const { az: prevAz } = computeAzimuthAndDistance(p0.e, p0.n, p1.e, p1.n);
    const backAz = normalizeAngle(prevAz + 180);
    const horizAngle = normalizeAngle(az - backAz);

    observations.push({
      fromStation: p1.name,
      toStation: p2.name,
      horizontalAngle: Number(horizAngle.toFixed(4)),
      azimuth: i === 0 ? Number(az.toFixed(4)) : '',
      horizontalDistance: Number(dist.toFixed(3)),
      slopeDistance: '',
      zenithAngle: '',
      targetHeight: 1.5,
      remarks: ''
    });
  }

  return { stations, observations };
}

// 3. Kisumu Open Traverse (20 points, sine wave)
function generateOpenTraverse() {
  const numPts = 20;
  const startE = 696000;
  const startN = 9988000;
  const pts = [];

  for (let i = 0; i < numPts; i++) {
    pts.push({
      name: `K${i + 1}`,
      e: startE + (i * 200), // Moving East
      n: startN + Math.sin(i * 0.5) * 500 // Oscillating North
    });
  }

  const stations = [];
  const observations = [];

  for (let i = 0; i < numPts; i++) {
    stations.push({
      stationName: pts[i].name,
      stationType: i === 0 ? 'control' : 'traverse',
      easting: i === 0 ? pts[i].e.toFixed(3) : '',
      northing: i === 0 ? pts[i].n.toFixed(3) : '',
      elevation: 1130,
      instrumentHeight: 1.5,
      isKnownPoint: i === 0,
      remarks: ''
    });
  }

  for (let i = 0; i < numPts - 1; i++) {
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p0 = i === 0 ? null : pts[i - 1];

    const { dist, az } = computeAzimuthAndDistance(p1.e, p1.n, p2.e, p2.n);
    let horizAngle = 0;
    
    if (i > 0) {
      const { az: prevAz } = computeAzimuthAndDistance(p0.e, p0.n, p1.e, p1.n);
      const backAz = normalizeAngle(prevAz + 180);
      horizAngle = normalizeAngle(az - backAz);
    }

    observations.push({
      fromStation: p1.name,
      toStation: p2.name,
      horizontalAngle: i === 0 ? '' : Number(horizAngle.toFixed(4)),
      azimuth: i === 0 ? Number(az.toFixed(4)) : '',
      horizontalDistance: Number(dist.toFixed(3)),
      slopeDistance: '',
      zenithAngle: '',
      targetHeight: 1.5,
      remarks: ''
    });
  }

  return { stations, observations };
}

const nairobi = generateClosedTraverse();
const mombasa = generateLoopTraverse();
const kisumu = generateOpenTraverse();

fs.writeFileSync('generated_samples.json', JSON.stringify({ nairobi, mombasa, kisumu }, null, 2));
console.log("Samples written to generated_samples.json");
