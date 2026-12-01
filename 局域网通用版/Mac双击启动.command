#!/bin/bash
cd "$(dirname "$0")"
/usr/bin/ruby 启动服务.rb
printf '\n按回车关闭窗口。'
read -r
