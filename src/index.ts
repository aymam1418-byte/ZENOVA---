import * as xb from 'xrblocks';
import { AppController } from './ui/AppController';
import { ZenovaXRScene } from './xr/ZenovaXRScene';

document.addEventListener('DOMContentLoaded', async () => {
  let controller: AppController | null = null;

  const xrScene = new ZenovaXRScene({
    onToggleVoice: () => {
      void controller?.toggleLiveVoice();
    },
    onSelectAssistant: (id) => {
      controller?.selectAssistant(id);
    },
  });

  const options = new xb.Options();
  options.setAppTitle('ZENOVA | زينوفا');
  options.setAppDescription('Your Voice. Your Intelligence. Your World.');
  options.reticles.enabled = true;
  options.controllers.visualizeRays = true;

  xb.add(xrScene);
  await xb.init(options);

  // Move XR Blocks WebGL canvas into the dedicated background stage
  const stage = document.getElementById('zenova-xr-stage');
  const canvas = xb.core?.renderer?.domElement;
  if (stage && canvas && canvas.parentElement !== stage) {
    stage.appendChild(canvas);
  }

  const appRoot = document.getElementById('zenova-app');
  if (appRoot) {
    controller = new AppController(appRoot, xrScene);
    controller.render();
  }
});
