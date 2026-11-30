"""Formigo store screenshots, both steps. Serve www/ first: python3 -m http.server 9631 --bind 127.0.0.1 -d www
Then: python3 scripts/screenshots.py   (real game frames with store_shots.py, then captions and exact sizes with store_compose.py)
"""
import os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
for step in (['store_shots.py', 'all'], ['store_compose.py']):
    subprocess.run([sys.executable, os.path.join(HERE, step[0])] + step[1:], check=True)
