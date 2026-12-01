(function () {
  const link = document.getElementById('scanLink');
  if (!window.LOCAL_URL || !window.QRCodeLocal) { link.textContent = '请使用启动文件打开计算器'; return; }
  link.href = window.LOCAL_URL;
  link.textContent = '本地访问地址：' + window.LOCAL_URL;
  const qr = new QRCodeLocal(-1, 0); qr.addData(window.LOCAL_URL); qr.make();
  const n = qr.getModuleCount(), border = 4, scale = 8;
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = (n + border * 2) * scale;
  const ctx = canvas.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.fillStyle = '#000';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.isDark(y, x)) ctx.fillRect((x + border)*scale, (y + border)*scale, scale, scale);
  document.getElementById('scanCode').src = canvas.toDataURL('image/png');
})();
