$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
try {
  $route = Get-NetRoute -AddressFamily IPv4 -DestinationPrefix '0.0.0.0/0' | Sort-Object RouteMetric,InterfaceMetric | Select-Object -First 1
  $addr = Get-NetIPAddress -InterfaceIndex $route.InterfaceIndex -AddressFamily IPv4 | Where-Object { $_.IPAddress -notlike '169.254.*' } | Select-Object -First 1
  if (-not $addr) { throw '未找到局域网地址，请先连接 Wi-Fi。' }
  $url = 'http://' + $addr.IPAddress + ':8765/'
  $listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Any, 8765)
  $listener.Start()
  Write-Host "本地地址：$url"
  Write-Host '请用同一 Wi-Fi 的手机扫码。保持窗口打开；关闭窗口即可停止服务。'
  Start-Process $url
  $files = @{ '/'='index.html'; '/index.html'='index.html'; '/style.css'='style.css'; '/app.js'='app.js'; '/qr-lib.js'='qr-lib.js'; '/local-qr.js'='local-qr.js' }
  $utf8 = [System.Text.UTF8Encoding]::new($false)
  while ($true) {
    $client = $listener.AcceptTcpClient()
    try {
      $client.ReceiveTimeout = 5000; $stream = $client.GetStream()
      $reader = [System.IO.StreamReader]::new($stream, [System.Text.Encoding]::ASCII, $false, 1024, $true)
      $line = $reader.ReadLine(); if (-not $line) { continue }
      do { $header = $reader.ReadLine() } while ($null -ne $header -and $header -ne '')
      $path = ($line -split ' ')[1].Split('?')[0]
      $type = 'text/javascript; charset=utf-8'; $data = $null
      if ($path -eq '/config.js') { $data = $utf8.GetBytes('window.LOCAL_URL="' + $url + '";') }
      elseif ($files.ContainsKey($path)) {
        $file = $files[$path]; $data = [System.IO.File]::ReadAllBytes((Join-Path $PSScriptRoot $file))
        if ($file -eq 'index.html') { $type='text/html; charset=utf-8' }; if ($file -eq 'style.css') { $type='text/css; charset=utf-8' }
      }
      if ($null -ne $data) { $head="HTTP/1.1 200 OK`r`nContent-Type: $type`r`nContent-Length: $($data.Length)`r`nCache-Control: no-store`r`nConnection: close`r`n`r`n"; $bytes=[System.Text.Encoding]::ASCII.GetBytes($head); $stream.Write($bytes,0,$bytes.Length); $stream.Write($data,0,$data.Length) }
      else { $bytes=[System.Text.Encoding]::ASCII.GetBytes("HTTP/1.1 404 Not Found`r`nContent-Length: 0`r`nConnection: close`r`n`r`n"); $stream.Write($bytes,0,$bytes.Length) }
    } catch { Write-Host "请求中断：$($_.Exception.Message)" } finally { $client.Close() }
  }
} catch { Write-Host "启动失败：$($_.Exception.Message)"; Read-Host '按回车退出' }
finally { if ($listener) { $listener.Stop() } }
