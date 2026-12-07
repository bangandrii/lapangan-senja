export function createInput(canvas) {
    const keys = {};
    const justPressedKeys = {};
    let mousePos = { x: 0, y: 0 };
    let lastClick = null;
    let clickConsumed = true;

    function onKeyDown(e) {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', ' '].includes(e.key)) {
            e.preventDefault();
        }
        if (!keys[e.code]) {
            justPressedKeys[e.code] = true;
        }
        keys[e.code] = true;
        // Also map standard key identifiers if code is missing or generic
        keys[e.key] = true;
    }

    function onKeyUp(e) {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', ' '].includes(e.key)) {
            e.preventDefault();
        }
        keys[e.code] = false;
        keys[e.key] = false;
    }

    function onMouseMove(e) {
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;
        mousePos.x = (e.clientX - rect.left) * scaleX;
        mousePos.y = (e.clientY - rect.top) * scaleY;
    }

    function onMouseDown(e) {
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;
        lastClick = {
            x: (e.clientX - rect.left) * scaleX,
            y: (e.clientY - rect.top) * scaleY
        };
        clickConsumed = false;
    }

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    canvas.addEventListener('mousemove', onMouseMove);
    canvas.addEventListener('mousedown', onMouseDown);

    return {
        isConfirmPressed() {
            const pressed = justPressedKeys['Enter'] || justPressedKeys['NumpadEnter'];
            justPressedKeys['Enter'] = false;
            justPressedKeys['NumpadEnter'] = false;
            return pressed;
        },
        isRestartPressed() {
            const pressed = justPressedKeys['KeyR'] || justPressedKeys['r'] || justPressedKeys['R'];
            justPressedKeys['KeyR'] = false;
            justPressedKeys['r'] = false;
            justPressedKeys['R'] = false;
            return pressed;
        },
        isPassPressed() {
            const pressed = justPressedKeys['Space'] || justPressedKeys[' '] || justPressedKeys['KeyX'] || justPressedKeys['x'] || justPressedKeys['X'];
            justPressedKeys['Space'] = false;
            justPressedKeys[' '] = false;
            justPressedKeys['KeyX'] = false;
            justPressedKeys['x'] = false;
            justPressedKeys['X'] = false;
            return pressed;
        },
        isShootPressed() {
            const pressed = justPressedKeys['KeyZ'] || justPressedKeys['z'] || justPressedKeys['Z'];
            justPressedKeys['KeyZ'] = false;
            justPressedKeys['z'] = false;
            justPressedKeys['Z'] = false;
            return pressed;
        },
        getMovement() {
            let x = 0;
            let y = 0;
            if (keys['ArrowLeft'] || keys['KeyA'] || keys['a'] || keys['A']) x -= 1;
            if (keys['ArrowRight'] || keys['KeyD'] || keys['d'] || keys['D']) x += 1;
            if (keys['ArrowUp'] || keys['KeyW'] || keys['w'] || keys['W']) y -= 1;
            if (keys['ArrowDown'] || keys['KeyS'] || keys['s'] || keys['S']) y += 1;

            if (x !== 0 && y !== 0) {
                x *= 0.7071;
                y *= 0.7071;
            }
            return { x, y };
        },
        isSprintHeld() {
            return !!(keys['ShiftLeft'] || keys['ShiftRight'] || keys['Shift']);
        },
        consumeClick() {
            if (clickConsumed || !lastClick) return null;
            clickConsumed = true;
            return { ...lastClick };
        },
        getMousePos() {
            return { ...mousePos };
        },
        destroy() {
            window.removeEventListener('keydown', onKeyDown);
            window.removeEventListener('keyup', onKeyUp);
            canvas.removeEventListener('mousemove', onMouseMove);
            canvas.removeEventListener('mousedown', onMouseDown);
        }
    };
}
