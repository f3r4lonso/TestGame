/* eslint-disable no-undef -- codigo original de terceros (MIT): globales compartidas por <script> */
Tile = Entity.extend({
    /**
     * Entity position on map grid
     */
    position: {},

    /**
     * Bitmap dimensions
     */
    size: {
        w: 32,
        h: 32
    },

    /**
     * Bitmap animation
     */
    bmp: null,

    material: '',

    init: function(material, position) {
        this.material = material;
        this.position = position;
        var img;
        if (material == 'grass') {
            img = gGameEngine.tilesImgs.grass;
        } else if (material == 'wall') {
            img = gGameEngine.tilesImgs.wall;
        } else if (material == 'wood') {
            img = gGameEngine.tilesImgs.wood;
        }
        // Adaptacion: hojas a 4x (celdas de 128 px). El suelo es una textura continua que
        // cubre 4x4 casillas; hornos y panes tienen 2x2 variantes repartidas al azar.
        var cell = this.size.w * 4;
        var cols = img.width / cell;
        var rows = img.height / cell;
        var col = Math.floor(Math.random() * cols);
        var row = Math.floor(Math.random() * rows);
        if (material == 'grass') {
            col = position.x % cols;
            row = position.y % rows;
        }
        this.bmp = new createjs.Bitmap(img);
        this.bmp.sourceRect = new createjs.Rectangle(col * cell, row * cell, cell, cell);
        this.bmp.scaleX = this.bmp.scaleY = this.size.w / cell;
        var pixels = Utils.convertToBitmapPosition(position);
        this.bmp.x = pixels.x;
        this.bmp.y = pixels.y;
    },

    update: function() {
    },

    remove: function() {
        gGameEngine.stage.removeChild(this.bmp);
        // Adaptacion: al romperse el pan aparece el premio que escondia (ver Bonus.init).
        if (this.material == 'wood') {
            for (var b = 0; b < gGameEngine.bonuses.length; b++) {
                var bonus = gGameEngine.bonuses[b];
                if (Utils.comparePositions(bonus.position, this.position)) {
                    bonus.bmp.visible = true;
                }
            }
        }
        for (var i = 0; i < gGameEngine.tiles.length; i++) {
            var tile = gGameEngine.tiles[i];
            if (this == tile) {
                gGameEngine.tiles.splice(i, 1);
            }
        }
    }
});