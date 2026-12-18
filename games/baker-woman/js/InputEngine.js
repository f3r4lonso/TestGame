/* eslint-disable no-undef -- codigo original de terceros (MIT): globales compartidas por <script> */
InputEngine = Class.extend({
    /**
     * A dictionary mapping ASCII key codes to string values describing
     * the action we want to take when that key is pressed.
     */
    bindings: {},

    /**
     * A dictionary mapping actions that might be taken in our game
     * to a boolean value indicating whether that action is currently being performed.
     */
    actions: {},

    listeners: [],

    init: function() {
    },

    setup: function() {
        this.bind(38, 'up');
        this.bind(37, 'left');
        this.bind(40, 'down');
        this.bind(39, 'right');
        this.bind(32, 'bomb');
        this.bind(18, 'bomb');

        this.bind(87, 'up2');
        this.bind(65, 'left2');
        this.bind(83, 'down2');
        this.bind(68, 'right2');
        this.bind(16, 'bomb2');

        this.bind(13, 'restart');
        this.bind(27, 'escape');
        this.bind(77, 'mute');

        if (this.isSetup) { return; }
        this.isSetup = true;
        document.addEventListener('keydown', this.onKeyDown);
        document.addEventListener('keyup', this.onKeyUp);
    },

    isSetup: false,
    typingKeys: {},

    /**
     * Adaptacion: el original solo leia teclado. Los controles tactiles usan este
     * metodo para simular pulsar (down=true) y soltar (down=false) una accion.
     */
    setAction: function(action, down) {
        if (down) {
            this.actions[action] = true;
        } else if (this.actions[action]) {
            this.actions[action] = false;
            var listeners = this.listeners[action];
            if (listeners) {
                for (var i = 0; i < listeners.length; i++) {
                    listeners[i]();
                }
            }
        }
    },

    /**
     * Adaptacion: no capturar teclas mientras se escribe en un campo de la pagina.
     */
    isTyping: function(event) {
        var t = event.target;
        return !!(t && (t.tagName == 'INPUT' || t.tagName == 'TEXTAREA' || t.isContentEditable));
    },

    /**
     * Adaptacion: teclas que el juego no debe capturar, para que la pagina las use
     * (Espacio/Enter activan el boton enfocado, Escape cierra paneles...).
     */
    activeOnControls: { 27: true, 77: true }, // con un boton enfocado, Escape (menu) y M (sonido) siguen activas
    shouldIgnore: function(event) {
        if (this.isTyping(event)) { return true; }
        // Panel de resultado o ranking (../scores.js) abiertos: el teclado es de la pagina.
        if (document.querySelector('.bg-overlay.show, .sc-modal.show')) { return true; }
        var t = event.target;
        var onControl = !!(t && t.closest && t.closest('button, a[href], select, [role="button"]'));
        return onControl && !this.activeOnControls[event.keyCode];
    },

    onKeyDown: function(event) {
        if (gInputEngine.shouldIgnore(event)) {
            gInputEngine.typingKeys[event.keyCode] = true;
            return;
        }
        var action = gInputEngine.bindings[event.keyCode];
        if (action) {
            gInputEngine.actions[action] = true;
            event.preventDefault();
        }
        return false;
    },

    onKeyUp: function(event) {
        // Una tecla pulsada dentro de un campo de texto no cuenta al soltarla,
        // aunque el campo ya no exista (p. ej. Enter al guardar el nombre).
        if (gInputEngine.typingKeys[event.keyCode]) {
            delete gInputEngine.typingKeys[event.keyCode];
            return;
        }
        if (gInputEngine.isTyping(event)) { return; }
        var action = gInputEngine.bindings[event.keyCode];
        if (action) {
            gInputEngine.actions[action] = false;

            var listeners = gInputEngine.listeners[action];
            if (listeners) {
                for (var i = 0; i < listeners.length; i++) {
                    var listener = listeners[i];
                    listener();
                }
            }
            event.preventDefault();
        }
        return false;
    },

    /**
     * The bind function takes an ASCII keycode and a string representing
     * the action to take when that key is pressed.
     */
    bind: function(key, action) {
        this.bindings[key] = action;
    },

    addListener: function(action, listener) {
        this.listeners[action] = this.listeners[action] || new Array();
        this.listeners[action].push(listener);
    },

    removeAllListeners: function() {
        this.listeners = [];
    }
});

gInputEngine = new InputEngine();