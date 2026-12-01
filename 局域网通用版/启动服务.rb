require 'socket'
require 'json'
require 'uri'
require 'timeout'
Dir.chdir(File.dirname(__FILE__))
port = 8765
ip = nil
begin
  route = `route -n get default 2>/dev/null`[/interface:\s*(\S+)/, 1] || 'en0'
  ip = `ipconfig getifaddr #{route} 2>/dev/null`.strip
rescue
end
if ip.nil? || ip.empty?
  puts '未找到局域网地址，请先连接 Wi-Fi。'
  exit 1
end
url = "http://#{ip}:#{port}/"
begin
  server = TCPServer.new('0.0.0.0', port)
rescue => e
  puts "无法启动服务：#{e.message}。请关闭其他占用 8765 端口的程序。"
  exit 1
end
puts "本地地址：#{url}\n请用同一 Wi-Fi 的手机扫码。保持此窗口打开；按 Control+C 退出。"
system('open', url)
allowed = {'/' => ['index.html','text/html; charset=utf-8'], '/index.html'=>['index.html','text/html; charset=utf-8'], '/style.css'=>['style.css','text/css; charset=utf-8'], '/app.js'=>['app.js','text/javascript; charset=utf-8'], '/qr-lib.js'=>['qr-lib.js','text/javascript; charset=utf-8'], '/local-qr.js'=>['local-qr.js','text/javascript; charset=utf-8']}
loop do
  client = server.accept
  Thread.new(client) do |c|
    begin
      Timeout.timeout(5) do
        line = c.gets
        if line
          path = line.split(' ')[1].to_s.split('?')[0]
          while (h=c.gets) && h != "\r\n" && h != "\n"; end
          if path == '/config.js'
            data = "window.LOCAL_URL=#{url.to_json};".b; type = 'text/javascript; charset=utf-8'
          elsif allowed[path]
            file, type = allowed[path]; data = File.binread(file)
          else
            data = nil
          end
          if data
            c.write "HTTP/1.1 200 OK\r\nContent-Type: #{type}\r\nContent-Length: #{data.bytesize}\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n"; c.write data
          else
            c.write "HTTP/1.1 404 Not Found\r\nContent-Length: 0\r\nConnection: close\r\n\r\n"
          end
        end
      end
    rescue StandardError
    ensure
      c.close rescue nil
    end
  end
end
