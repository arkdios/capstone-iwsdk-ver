- Laptop: TODO (CPU, GPU, RAM)  
CPU: 11th Gen Intel(R) Core(TM) i7-11800H @ 2.30GHz, 8, 16  
GPU: Meta Virtual Monitor, Intel(R) UHD Graphics, NVIDIA GeForce RTX 3060 Laptop GPU  
RAM: 15.7  
- Node: v26.13.0  
- Chrome: 158.0.8127.38 (Official Build) (64-bit) (cohort: Control), WebGL: Hardware accelerated  
- IWSDK version (npm ls @iwsdk/core): @iwsdk/core@1.2.0  
- Step 1 dev server runs: pass
- Step 3 mouse drag works: pass (partially since it can only be dragged for a short amount of time)
- Step 4 Pages URL works: fail
- Step 5 fetch on dev URL: pass
- Step 5 fetch on Pages URL: fail (GitHub Pages failed)
- Step 6 node --test: pass
- Verdict: IWSDK
- Step 8 one Three.js copy: yes
- Step 9 camera controls work, ring drag still works: pass
- Step 10 node --test (pass count): 20
- Step 11 pulley slots: pass partially (easy to grab: no)
- Step 12 dial: pass / fail (readable at default zoom: yes, distance needed: )
- Step 13 mass snap: pass partially, I could still pushed it away for more than 10 meters
- Step 14 question button: pass (fallback after stopping the server: pass)
- Step 15 offline run: pass (size in MB: 3.5, failed requests: )
- Step 16 FPS idle / pulley drag / zoomed in / mass hanging: varies from 80 to 100