/* eslint-disable no-undef -- codigo original de terceros (MIT): globales compartidas por <script> */
Bonus = Entity.extend({
    types: ['speed', 'bomb', 'fire'],

    type: '',
    position: {},
    bmp: null,

    init: function(position, typePosition) {
        this.type = this.types[typePosition];

        this.position = position;

        this.bmp = new createjs.Bitmap(gGameEngine.bonusesImg);
        var pixels = Utils.convertToBitmapPosition(position);
        this.bmp.x = pixels.x;
        this.bmp.y = pixels.y;
        // Adaptacion: hoja a mayor resolucion (celdas cuadradas del alto de la imagen).
        var cell = gGameEngine.bonusesImg.height;
        this.bmp.sourceRect = new createjs.Rectangle(typePosition * cell, 0, cell, cell);
        this.bmp.scaleX = this.bmp.scaleY = 32 / cell;
        // Adaptacion: el pan no tapa la casilla entera, asi que el premio se oculta hasta
        // que se rompe el pan que lo cubre (Tile.remove lo muestra).
        for (var i = 0; i < gGameEngine.tiles.length; i++) {
            var tile = gGameEngine.tiles[i];
            if (tile.material == 'wood' && Utils.comparePositions(tile.position, position)) {
                this.bmp.visible = false;
            }
        }
        gGameEngine.stage.addChild(this.bmp);
    },

    destroy: function() {
        gGameEngine.stage.removeChild(this.bmp);
        Utils.removeFromArray(gGameEngine.bonuses, this);
    }
});