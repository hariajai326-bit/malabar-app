/* extra flowers on the login background, added to the existing drawing */
(function () {
    var svg = document.querySelector('#loginOverlay .lr-bgflowers');
    if (!svg || svg.querySelector('.mf')) return;
    var NS = 'http://www.w3.org/2000/svg';
    function el(parent, tag, attrs) {
        var e = document.createElementNS(NS, tag);
        for (var k in attrs) e.setAttribute(k, attrs[k]);
        parent.appendChild(e);
        return e;
    }
    var layer = el(svg, 'g', { 'class': 'mf' });
    function blossom(x, y, r, turn, fade) {
        var g = el(layer, 'g', { transform: 'translate(' + x + ' ' + y + ') rotate(' + turn + ')', opacity: fade || 1 });
        for (var i = 0; i < 5; i++) el(g, 'ellipse', { 'class': 'fp', cx: 0, cy: -r * 0.62, rx: r * 0.42, ry: r * 0.62, transform: 'rotate(' + i * 72 + ')' });
        el(g, 'circle', { 'class': 'fc', r: r * 0.28 });
    }
    /* flowers on stems: x, head height, size */
    [[45, 450, 20], [100, 340, 16], [150, 505, 22], [215, 410, 14], [262, 540, 18], [318, 465, 23], [372, 555, 15], [430, 515, 19],
     [505, 565, 16], [566, 525, 21], [628, 560, 15], [685, 470, 22], [742, 535, 17], [800, 450, 14], [848, 520, 23], [925, 480, 18], [975, 395, 15]]
        .forEach(function (f, i) {
            var x = f[0], y = f[1], bend = i % 2 ? 14 : -14;
            el(layer, 'path', { 'class': 'fs', d: 'M' + (x - bend / 2) + ' 620 Q' + (x + bend) + ' ' + ((y + 620) / 2) + ' ' + x + ' ' + y });
            blossom(x, y, f[2], i * 23);
        });
    /* small blossoms drifting higher up: x, y, size */
    [[60, 70, 13], [135, 165, 9], [215, 60, 11], [75, 250, 8], [275, 190, 14], [330, 95, 8], [250, 305, 10], [410, 45, 10],
     [590, 55, 9], [680, 120, 13], [745, 45, 8], [800, 180, 11], [865, 80, 14], [940, 150, 9], [725, 275, 10], [955, 285, 12],
     [175, 255, 7], [900, 320, 8]]
        .forEach(function (f, i) { blossom(f[0], f[1], f[2], i * 31, 0.75); });
})();
