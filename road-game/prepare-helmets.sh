set -eu
for n in 3535 3536 3551 3557 3558 3559; do
 convert helmet-assets/IMG_$n.PNG -resize '1280x1024>' -quality 96 helmet-assets/$n.webp
done
node build.mjs
node helmet-demo.mjs
