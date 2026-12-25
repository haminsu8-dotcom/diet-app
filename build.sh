#!/bin/bash
# 모양 파일(app.css)을 다시 만들고, index.html 이 부르는 번호(?v=)도 같이 바꿈
# → 휴대폰이 예전 모양 파일을 다시 쓰지 않게 함. 클래스를 새로 썼으면 꼭 이 파일로 빌드할 것.
set -e
cd "$(dirname "$0")"
npx -y tailwindcss@3.4.17 -i tailwind.input.css --content index.html -o app.css --minify
v=$(md5sum app.css | cut -c1-8)
sed -i -E "s|href=\"app\.css(\?v=[0-9a-f]+)?\"|href=\"app.css?v=$v\"|" index.html
echo "app.css?v=$v"
