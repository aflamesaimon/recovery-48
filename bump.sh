#!/bin/sh
# Run before each push: stamps every css/js link so browsers never mix old and new files.
v=$(date +%y%m%d%H%M)
perl -pi -e "s{((?:css|js|\.)/[a-z]+\.(?:css|js))(\?v=\d+)?(?=[\"'])}{\$1?v=$v}g" index.html js/*.js
