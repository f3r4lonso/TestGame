/* eslint-disable no-undef, no-redeclare -- codigo original de terceros (MIT): globales compartidas por <script> */
Fire = Entity.extend({
    /**
     * Entity position on map grid
     */
    position: {},

    /**
     * Bitmap dimensions
     */
    size: {
        w: 38,
        h: 38
    },

    /**
     * Bitmap animation
     */
    bmp: null,

    /**
     * The bomb that triggered this fire
     */
    bomb: null,

    init: function(position, bomb) {
        this.bomb = bomb;

        // Adaptacion: la hoja puede venir a mayor resolucion; se dibuja a 38 px igualmente.
        var density = gGameEngine.fireImg.height / this.size.h;
        var spriteSheet = new createjs.SpriteSheet({
            images: [gGameEngine.fireImg],
            frames: { width: this.size.w * density, height: this.size.h * density, regX: 0, regY: 0 },
            animations: {
                idle: [0, 5, null, 0.4],
            }
        });
        this.bmp = new createjs.Sprite(spriteSheet);
        this.bmp.scaleX = this.bmp.scaleY = 1 / density;
        this.bmp.gotoAndPlay('idle');
        var that = this;
        this.bmp.addEventListener('animationend', function() {
            that.remove();
        });

        this.position = position;

        var pixels = Utils.convertToBitmapPosition(position);
        // Celda de 38 px centrada en la casilla de 32 px (Baker Woman: ver FIRE_OX/FIRE_OY del generador).
        this.bmp.x = pixels.x - 3;
        this.bmp.y = pixels.y - 3;

        gGameEngine.stage.addChild(this.bmp);
    },

    update: function() {
    },

    remove: function() {
        if (this.bomb.explodeListener) {
            this.bomb.explodeListener();
            this.bomb.explodeListener = null;
        }

        gGameEngine.stage.removeChild(this.bmp);

        for (var i = 0; i < this.bomb.fires.length; i++) {
            var fire = this.bomb.fires[i];
            if (this == fire) {
                this.bomb.fires.splice(i, 1);
            }
        }

        for (var i = 0; i < gGameEngine.bombs.length; i++) {
            var bomb = gGameEngine.bombs[i];
            if (this.bomb == bomb) {
                gGameEngine.bombs.splice(i, 1);
            }
        }
    }
});