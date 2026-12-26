// A postcard of what the camera sees right now, drawn on the visitor's own device and sent nowhere.
const WIDE = 1600;
const HIGH = 1130;

export function postcard(picture, { title, line }) {
  const c = document.createElement("canvas");
  c.width = WIDE;
  c.height = HIGH;
  const g = c.getContext("2d");
  g.fillStyle = "#f5ecd6";
  g.fillRect(0, 0, WIDE, HIGH);
  // the picture, cut to fit
  const [x, y, w, h] = [44, 44, WIDE - 88, 850];
  const k = Math.max(w / picture.width, h / picture.height);
  const sw = w / k;
  const sh = h / k;
  g.drawImage(picture, (picture.width - sw) / 2, (picture.height - sh) * 0.42, sw, sh, x, y, w, h);
  g.fillStyle = "#1c1a17";
  g.textBaseline = "alphabetic";
  g.font = "400 118px 'League Gothic', Impact, sans-serif";
  g.fillText(title, 48, 1026, 1090);
  g.fillStyle = "#4d463b";
  g.font = "500 32px Archivo, system-ui, sans-serif";
  g.fillText(line, 52, 1080, 1090);
  // the stamp
  const [X, Y, S, T] = [1364, 916, 188, 178];
  g.save();
  g.translate(X + S / 2, Y + T / 2);
  g.rotate(0.035);
  g.translate(-S / 2, -T / 2);
  g.fillStyle = "#fffaf0";
  g.shadowColor = "rgba(40,24,8,.35)";
  g.shadowBlur = 8;
  g.fillRect(0, 0, S, T);
  g.shadowBlur = 0;
  g.fillStyle = "#f5ecd6";
  for (let i = 0; i <= 14; i++) for (const e of [0, T]) dot(g, (i * S) / 14, e, 4.4);
  for (let i = 0; i <= 13; i++) for (const e of [0, S]) dot(g, e, (i * T) / 13, 4.4);
  g.fillStyle = "#1c6f64";
  g.fillRect(14, 14, S - 28, T - 28);
  g.fillStyle = "#f0c04a";
  dot(g, 132, 52, 18);
  g.fillStyle = "#f5ecd6";
  g.fillRect(58, 58, 30, 92);
  g.fillRect(66, 38, 14, 22);
  g.beginPath();
  g.moveTo(66, 38);
  g.lineTo(73, 24);
  g.lineTo(80, 38);
  g.fill();
  g.fillRect(14, 132, 74, 20);
  g.fillStyle = "#1c6f64";
  for (const q of [72, 94, 116]) {
    g.beginPath();
    g.arc(73, q, 7, Math.PI, 0);
    g.fillRect(66, q, 14, 9);
    g.fill();
  }
  g.fillStyle = "#c23a28";
  g.fillRect(14, 152, S - 28, 12);
  g.restore();
  // the postmark
  g.save();
  g.translate(1262, 1002);
  g.rotate(-0.2);
  g.strokeStyle = g.fillStyle = "rgba(28,26,23,.74)";
  g.lineWidth = 3.4;
  for (const r of [78, 54]) {
    g.beginPath();
    g.arc(0, 0, r, 0, 7);
    g.stroke();
  }
  g.font = "700 19px Archivo, system-ui, sans-serif";
  g.textAlign = "center";
  const word = "CASABLANCA";
  [...word].forEach((l, i) => {
    g.save();
    g.rotate((i - (word.length - 1) / 2) * 0.29);
    g.fillText(l, 0, -59);
    g.restore();
  });
  g.font = "400 46px 'League Gothic', Impact, sans-serif";
  g.fillText("MB", 0, 17);
  for (let i = 0; i < 4; i++) {
    g.beginPath();
    for (let q = 0; q <= 40; q++) g.lineTo(84 + q * 5, -34 + i * 22 + Math.sin(q * 0.55) * 6);
    g.stroke();
  }
  g.restore();
  return c.toDataURL("image/jpeg", 0.9);
}
function dot(g, x, y, r) {
  g.beginPath();
  g.arc(x, y, r, 0, 7);
  g.fill();
}
