/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
// panel.js
// The small panel next to the bench. It only shows inside VR, where the page HUD cannot be seen,
// and holds the Exit VR button. Outside VR the Enter VR button is on the page HUD (lab-hud.js).
import { createSystem, VisibilityState } from '@iwsdk/core';
export class PanelSystem extends createSystem({}) {
    init() {
        const panel = this.world.getSceneObject('welcome-panel');
        const xrButton = panel?.getElementById('xr-button');
        const exitButton = panel?.getElementById('exit-button');
        if (xrButton == null || exitButton == null) {
            return;
        }
        xrButton.setProperties({ display: 'none' }); // entering VR is a page HUD button now
        // A native APK (built with build:metavr) has no browser to exit to: its
        // runtime would start a new session at once. Leave quitting to the system
        // menu there.
        const canExit = !navigator.userAgent.includes('IWERNative');
        const exitXR = () => this.world.exitXR();
        exitButton.addEventListener('click', exitXR);
        this.cleanupFuncs.push(() => exitButton.removeEventListener('click', exitXR), this.world.visibilityState.subscribe((visibilityState) => {
            const inVR = visibilityState !== VisibilityState.NonImmersive;
            panel.visible = inVR;
            exitButton.setProperties({ display: canExit && inVR ? 'flex' : 'none' });
        }));
    }
}
