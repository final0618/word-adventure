(()=>{
//---------------------------------------------------------------------
//
// QR Code Generator for JavaScript
//
// Copyright (c) 2009 Kazuhiko Arase
//
// URL: http://www.d-project.com/
//
// Licensed under the MIT license:
//  http://www.opensource.org/licenses/mit-license.php
//
// The word 'QR Code' is registered trademark of
// DENSO WAVE INCORPORATED
//  http://www.denso-wave.com/qrcode/faqpatent-e.html
//
//---------------------------------------------------------------------

var qrcode = function() {

  //---------------------------------------------------------------------
  // qrcode
  //---------------------------------------------------------------------

  /**
   * qrcode
   * @param typeNumber 1 to 40
   * @param errorCorrectionLevel 'L','M','Q','H'
   */
  var qrcode = function(typeNumber, errorCorrectionLevel) {

    var PAD0 = 0xEC;
    var PAD1 = 0x11;

    var _typeNumber = typeNumber;
    var _errorCorrectionLevel = QRErrorCorrectionLevel[errorCorrectionLevel];
    var _modules = null;
    var _moduleCount = 0;
    var _dataCache = null;
    var _dataList = [];

    var _this = {};

    var makeImpl = function(test, maskPattern) {

      _moduleCount = _typeNumber * 4 + 17;
      _modules = function(moduleCount) {
        var modules = new Array(moduleCount);
        for (var row = 0; row < moduleCount; row += 1) {
          modules[row] = new Array(moduleCount);
          for (var col = 0; col < moduleCount; col += 1) {
            modules[row][col] = null;
          }
        }
        return modules;
      }(_moduleCount);

      setupPositionProbePattern(0, 0);
      setupPositionProbePattern(_moduleCount - 7, 0);
      setupPositionProbePattern(0, _moduleCount - 7);
      setupPositionAdjustPattern();
      setupTimingPattern();
      setupTypeInfo(test, maskPattern);

      if (_typeNumber >= 7) {
        setupTypeNumber(test);
      }

      if (_dataCache == null) {
        _dataCache = createData(_typeNumber, _errorCorrectionLevel, _dataList);
      }

      mapData(_dataCache, maskPattern);
    };

    var setupPositionProbePattern = function(row, col) {

      for (var r = -1; r <= 7; r += 1) {

        if (row + r <= -1 || _moduleCount <= row + r) continue;

        for (var c = -1; c <= 7; c += 1) {

          if (col + c <= -1 || _moduleCount <= col + c) continue;

          if ( (0 <= r && r <= 6 && (c == 0 || c == 6) )
              || (0 <= c && c <= 6 && (r == 0 || r == 6) )
              || (2 <= r && r <= 4 && 2 <= c && c <= 4) ) {
            _modules[row + r][col + c] = true;
          } else {
            _modules[row + r][col + c] = false;
          }
        }
      }
    };

    var getBestMaskPattern = function() {

      var minLostPoint = 0;
      var pattern = 0;

      for (var i = 0; i < 8; i += 1) {

        makeImpl(true, i);

        var lostPoint = QRUtil.getLostPoint(_this);

        if (i == 0 || minLostPoint > lostPoint) {
          minLostPoint = lostPoint;
          pattern = i;
        }
      }

      return pattern;
    };

    var setupTimingPattern = function() {

      for (var r = 8; r < _moduleCount - 8; r += 1) {
        if (_modules[r][6] != null) {
          continue;
        }
        _modules[r][6] = (r % 2 == 0);
      }

      for (var c = 8; c < _moduleCount - 8; c += 1) {
        if (_modules[6][c] != null) {
          continue;
        }
        _modules[6][c] = (c % 2 == 0);
      }
    };

    var setupPositionAdjustPattern = function() {

      var pos = QRUtil.getPatternPosition(_typeNumber);

      for (var i = 0; i < pos.length; i += 1) {

        for (var j = 0; j < pos.length; j += 1) {

          var row = pos[i];
          var col = pos[j];

          if (_modules[row][col] != null) {
            continue;
          }

          for (var r = -2; r <= 2; r += 1) {

            for (var c = -2; c <= 2; c += 1) {

              if (r == -2 || r == 2 || c == -2 || c == 2
                  || (r == 0 && c == 0) ) {
                _modules[row + r][col + c] = true;
              } else {
                _modules[row + r][col + c] = false;
              }
            }
          }
        }
      }
    };

    var setupTypeNumber = function(test) {

      var bits = QRUtil.getBCHTypeNumber(_typeNumber);

      for (var i = 0; i < 18; i += 1) {
        var mod = (!test && ( (bits >> i) & 1) == 1);
        _modules[Math.floor(i / 3)][i % 3 + _moduleCount - 8 - 3] = mod;
      }

      for (var i = 0; i < 18; i += 1) {
        var mod = (!test && ( (bits >> i) & 1) == 1);
        _modules[i % 3 + _moduleCount - 8 - 3][Math.floor(i / 3)] = mod;
      }
    };

    var setupTypeInfo = function(test, maskPattern) {

      var data = (_errorCorrectionLevel << 3) | maskPattern;
      var bits = QRUtil.getBCHTypeInfo(data);

      // vertical
      for (var i = 0; i < 15; i += 1) {

        var mod = (!test && ( (bits >> i) & 1) == 1);

        if (i < 6) {
          _modules[i][8] = mod;
        } else if (i < 8) {
          _modules[i + 1][8] = mod;
        } else {
          _modules[_moduleCount - 15 + i][8] = mod;
        }
      }

      // horizontal
      for (var i = 0; i < 15; i += 1) {

        var mod = (!test && ( (bits >> i) & 1) == 1);

        if (i < 8) {
          _modules[8][_moduleCount - i - 1] = mod;
        } else if (i < 9) {
          _modules[8][15 - i - 1 + 1] = mod;
        } else {
          _modules[8][15 - i - 1] = mod;
        }
      }

      // fixed module
      _modules[_moduleCount - 8][8] = (!test);
    };

    var mapData = function(data, maskPattern) {

      var inc = -1;
      var row = _moduleCount - 1;
      var bitIndex = 7;
      var byteIndex = 0;
      var maskFunc = QRUtil.getMaskFunction(maskPattern);

      for (var col = _moduleCount - 1; col > 0; col -= 2) {

        if (col == 6) col -= 1;

        while (true) {

          for (var c = 0; c < 2; c += 1) {

            if (_modules[row][col - c] == null) {

              var dark = false;

              if (byteIndex < data.length) {
                dark = ( ( (data[byteIndex] >>> bitIndex) & 1) == 1);
              }

              var mask = maskFunc(row, col - c);

              if (mask) {
                dark = !dark;
              }

              _modules[row][col - c] = dark;
              bitIndex -= 1;

              if (bitIndex == -1) {
                byteIndex += 1;
                bitIndex = 7;
              }
            }
          }

          row += inc;

          if (row < 0 || _moduleCount <= row) {
            row -= inc;
            inc = -inc;
            break;
          }
        }
      }
    };

    var createBytes = function(buffer, rsBlocks) {

      var offset = 0;

      var maxDcCount = 0;
      var maxEcCount = 0;

      var dcdata = new Array(rsBlocks.length);
      var ecdata = new Array(rsBlocks.length);

      for (var r = 0; r < rsBlocks.length; r += 1) {

        var dcCount = rsBlocks[r].dataCount;
        var ecCount = rsBlocks[r].totalCount - dcCount;

        maxDcCount = Math.max(maxDcCount, dcCount);
        maxEcCount = Math.max(maxEcCount, ecCount);

        dcdata[r] = new Array(dcCount);

        for (var i = 0; i < dcdata[r].length; i += 1) {
          dcdata[r][i] = 0xff & buffer.getBuffer()[i + offset];
        }
        offset += dcCount;

        var rsPoly = QRUtil.getErrorCorrectPolynomial(ecCount);
        var rawPoly = qrPolynomial(dcdata[r], rsPoly.getLength() - 1);

        var modPoly = rawPoly.mod(rsPoly);
        ecdata[r] = new Array(rsPoly.getLength() - 1);
        for (var i = 0; i < ecdata[r].length; i += 1) {
          var modIndex = i + modPoly.getLength() - ecdata[r].length;
          ecdata[r][i] = (modIndex >= 0)? modPoly.getAt(modIndex) : 0;
        }
      }

      var totalCodeCount = 0;
      for (var i = 0; i < rsBlocks.length; i += 1) {
        totalCodeCount += rsBlocks[i].totalCount;
      }

      var data = new Array(totalCodeCount);
      var index = 0;

      for (var i = 0; i < maxDcCount; i += 1) {
        for (var r = 0; r < rsBlocks.length; r += 1) {
          if (i < dcdata[r].length) {
            data[index] = dcdata[r][i];
            index += 1;
          }
        }
      }

      for (var i = 0; i < maxEcCount; i += 1) {
        for (var r = 0; r < rsBlocks.length; r += 1) {
          if (i < ecdata[r].length) {
            data[index] = ecdata[r][i];
            index += 1;
          }
        }
      }

      return data;
    };

    var createData = function(typeNumber, errorCorrectionLevel, dataList) {

      var rsBlocks = QRRSBlock.getRSBlocks(typeNumber, errorCorrectionLevel);

      var buffer = qrBitBuffer();

      for (var i = 0; i < dataList.length; i += 1) {
        var data = dataList[i];
        buffer.put(data.getMode(), 4);
        buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber) );
        data.write(buffer);
      }

      // calc num max data.
      var totalDataCount = 0;
      for (var i = 0; i < rsBlocks.length; i += 1) {
        totalDataCount += rsBlocks[i].dataCount;
      }

      if (buffer.getLengthInBits() > totalDataCount * 8) {
        throw 'code length overflow. ('
          + buffer.getLengthInBits()
          + '>'
          + totalDataCount * 8
          + ')';
      }

      // end code
      if (buffer.getLengthInBits() + 4 <= totalDataCount * 8) {
        buffer.put(0, 4);
      }

      // padding
      while (buffer.getLengthInBits() % 8 != 0) {
        buffer.putBit(false);
      }

      // padding
      while (true) {

        if (buffer.getLengthInBits() >= totalDataCount * 8) {
          break;
        }
        buffer.put(PAD0, 8);

        if (buffer.getLengthInBits() >= totalDataCount * 8) {
          break;
        }
        buffer.put(PAD1, 8);
      }

      return createBytes(buffer, rsBlocks);
    };

    _this.addData = function(data, mode) {

      mode = mode || 'Byte';

      var newData = null;

      switch(mode) {
      case 'Numeric' :
        newData = qrNumber(data);
        break;
      case 'Alphanumeric' :
        newData = qrAlphaNum(data);
        break;
      case 'Byte' :
        newData = qr8BitByte(data);
        break;
      case 'Kanji' :
        newData = qrKanji(data);
        break;
      default :
        throw 'mode:' + mode;
      }

      _dataList.push(newData);
      _dataCache = null;
    };

    _this.isDark = function(row, col) {
      if (row < 0 || _moduleCount <= row || col < 0 || _moduleCount <= col) {
        throw row + ',' + col;
      }
      return _modules[row][col];
    };

    _this.getModuleCount = function() {
      return _moduleCount;
    };

    _this.make = function() {
      if (_typeNumber < 1) {
        var typeNumber = 1;

        for (; typeNumber < 40; typeNumber++) {
          var rsBlocks = QRRSBlock.getRSBlocks(typeNumber, _errorCorrectionLevel);
          var buffer = qrBitBuffer();

          for (var i = 0; i < _dataList.length; i++) {
            var data = _dataList[i];
            buffer.put(data.getMode(), 4);
            buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber) );
            data.write(buffer);
          }

          var totalDataCount = 0;
          for (var i = 0; i < rsBlocks.length; i++) {
            totalDataCount += rsBlocks[i].dataCount;
          }

          if (buffer.getLengthInBits() <= totalDataCount * 8) {
            break;
          }
        }

        _typeNumber = typeNumber;
      }

      makeImpl(false, getBestMaskPattern() );
    };

    _this.createTableTag = function(cellSize, margin) {

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      var qrHtml = '';

      qrHtml += '<table style="';
      qrHtml += ' border-width: 0px; border-style: none;';
      qrHtml += ' border-collapse: collapse;';
      qrHtml += ' padding: 0px; margin: ' + margin + 'px;';
      qrHtml += '">';
      qrHtml += '<tbody>';

      for (var r = 0; r < _this.getModuleCount(); r += 1) {

        qrHtml += '<tr>';

        for (var c = 0; c < _this.getModuleCount(); c += 1) {
          qrHtml += '<td style="';
          qrHtml += ' border-width: 0px; border-style: none;';
          qrHtml += ' border-collapse: collapse;';
          qrHtml += ' padding: 0px; margin: 0px;';
          qrHtml += ' width: ' + cellSize + 'px;';
          qrHtml += ' height: ' + cellSize + 'px;';
          qrHtml += ' background-color: ';
          qrHtml += _this.isDark(r, c)? '#000000' : '#ffffff';
          qrHtml += ';';
          qrHtml += '"/>';
        }

        qrHtml += '</tr>';
      }

      qrHtml += '</tbody>';
      qrHtml += '</table>';

      return qrHtml;
    };

    _this.createSvgTag = function(cellSize, margin, alt, title) {

      var opts = {};
      if (typeof arguments[0] == 'object') {
        // Called by options.
        opts = arguments[0];
        // overwrite cellSize and margin.
        cellSize = opts.cellSize;
        margin = opts.margin;
        alt = opts.alt;
        title = opts.title;
      }

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      // Compose alt property surrogate
      alt = (typeof alt === 'string') ? {text: alt} : alt || {};
      alt.text = alt.text || null;
      alt.id = (alt.text) ? alt.id || 'qrcode-description' : null;

      // Compose title property surrogate
      title = (typeof title === 'string') ? {text: title} : title || {};
      title.text = title.text || null;
      title.id = (title.text) ? title.id || 'qrcode-title' : null;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var c, mc, r, mr, qrSvg='', rect;

      rect = 'l' + cellSize + ',0 0,' + cellSize +
        ' -' + cellSize + ',0 0,-' + cellSize + 'z ';

      qrSvg += '<svg version="1.1" xmlns="http://www.w3.org/2000/svg"';
      qrSvg += !opts.scalable ? ' width="' + size + 'px" height="' + size + 'px"' : '';
      qrSvg += ' viewBox="0 0 ' + size + ' ' + size + '" ';
      qrSvg += ' preserveAspectRatio="xMinYMin meet"';
      qrSvg += (title.text || alt.text) ? ' role="img" aria-labelledby="' +
          escapeXml([title.id, alt.id].join(' ').trim() ) + '"' : '';
      qrSvg += '>';
      qrSvg += (title.text) ? '<title id="' + escapeXml(title.id) + '">' +
          escapeXml(title.text) + '</title>' : '';
      qrSvg += (alt.text) ? '<description id="' + escapeXml(alt.id) + '">' +
          escapeXml(alt.text) + '</description>' : '';
      qrSvg += '<rect width="100%" height="100%" fill="white" cx="0" cy="0"/>';
      qrSvg += '<path d="';

      for (r = 0; r < _this.getModuleCount(); r += 1) {
        mr = r * cellSize + margin;
        for (c = 0; c < _this.getModuleCount(); c += 1) {
          if (_this.isDark(r, c) ) {
            mc = c*cellSize+margin;
            qrSvg += 'M' + mc + ',' + mr + rect;
          }
        }
      }

      qrSvg += '" stroke="transparent" fill="black"/>';
      qrSvg += '</svg>';

      return qrSvg;
    };

    _this.createDataURL = function(cellSize, margin) {

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var min = margin;
      var max = size - margin;

      return createDataURL(size, size, function(x, y) {
        if (min <= x && x < max && min <= y && y < max) {
          var c = Math.floor( (x - min) / cellSize);
          var r = Math.floor( (y - min) / cellSize);
          return _this.isDark(r, c)? 0 : 1;
        } else {
          return 1;
        }
      } );
    };

    _this.createImgTag = function(cellSize, margin, alt) {

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;

      var img = '';
      img += '<img';
      img += '\u0020src="';
      img += _this.createDataURL(cellSize, margin);
      img += '"';
      img += '\u0020width="';
      img += size;
      img += '"';
      img += '\u0020height="';
      img += size;
      img += '"';
      if (alt) {
        img += '\u0020alt="';
        img += escapeXml(alt);
        img += '"';
      }
      img += '/>';

      return img;
    };

    var escapeXml = function(s) {
      var escaped = '';
      for (var i = 0; i < s.length; i += 1) {
        var c = s.charAt(i);
        switch(c) {
        case '<': escaped += '&lt;'; break;
        case '>': escaped += '&gt;'; break;
        case '&': escaped += '&amp;'; break;
        case '"': escaped += '&quot;'; break;
        default : escaped += c; break;
        }
      }
      return escaped;
    };

    var _createHalfASCII = function(margin) {
      var cellSize = 1;
      margin = (typeof margin == 'undefined')? cellSize * 2 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var min = margin;
      var max = size - margin;

      var y, x, r1, r2, p;

      var blocks = {
        '██': '█',
        '█ ': '▀',
        ' █': '▄',
        '  ': ' '
      };

      var blocksLastLineNoMargin = {
        '██': '▀',
        '█ ': '▀',
        ' █': ' ',
        '  ': ' '
      };

      var ascii = '';
      for (y = 0; y < size; y += 2) {
        r1 = Math.floor((y - min) / cellSize);
        r2 = Math.floor((y + 1 - min) / cellSize);
        for (x = 0; x < size; x += 1) {
          p = '█';

          if (min <= x && x < max && min <= y && y < max && _this.isDark(r1, Math.floor((x - min) / cellSize))) {
            p = ' ';
          }

          if (min <= x && x < max && min <= y+1 && y+1 < max && _this.isDark(r2, Math.floor((x - min) / cellSize))) {
            p += ' ';
          }
          else {
            p += '█';
          }

          // Output 2 characters per pixel, to create full square. 1 character per pixels gives only half width of square.
          ascii += (margin < 1 && y+1 >= max) ? blocksLastLineNoMargin[p] : blocks[p];
        }

        ascii += '\n';
      }

      if (size % 2 && margin > 0) {
        return ascii.substring(0, ascii.length - size - 1) + Array(size+1).join('▀');
      }

      return ascii.substring(0, ascii.length-1);
    };

    _this.createASCII = function(cellSize, margin) {
      cellSize = cellSize || 1;

      if (cellSize < 2) {
        return _createHalfASCII(margin);
      }

      cellSize -= 1;
      margin = (typeof margin == 'undefined')? cellSize * 2 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var min = margin;
      var max = size - margin;

      var y, x, r, p;

      var white = Array(cellSize+1).join('██');
      var black = Array(cellSize+1).join('  ');

      var ascii = '';
      var line = '';
      for (y = 0; y < size; y += 1) {
        r = Math.floor( (y - min) / cellSize);
        line = '';
        for (x = 0; x < size; x += 1) {
          p = 1;

          if (min <= x && x < max && min <= y && y < max && _this.isDark(r, Math.floor((x - min) / cellSize))) {
            p = 0;
          }

          // Output 2 characters per pixel, to create full square. 1 character per pixels gives only half width of square.
          line += p ? white : black;
        }

        for (r = 0; r < cellSize; r += 1) {
          ascii += line + '\n';
        }
      }

      return ascii.substring(0, ascii.length-1);
    };

    _this.renderTo2dContext = function(context, cellSize) {
      cellSize = cellSize || 2;
      var length = _this.getModuleCount();
      for (var row = 0; row < length; row++) {
        for (var col = 0; col < length; col++) {
          context.fillStyle = _this.isDark(row, col) ? 'black' : 'white';
          context.fillRect(row * cellSize, col * cellSize, cellSize, cellSize);
        }
      }
    }

    return _this;
  };

  //---------------------------------------------------------------------
  // qrcode.stringToBytes
  //---------------------------------------------------------------------

  qrcode.stringToBytesFuncs = {
    'default' : function(s) {
      var bytes = [];
      for (var i = 0; i < s.length; i += 1) {
        var c = s.charCodeAt(i);
        bytes.push(c & 0xff);
      }
      return bytes;
    }
  };

  qrcode.stringToBytes = qrcode.stringToBytesFuncs['default'];

  //---------------------------------------------------------------------
  // qrcode.createStringToBytes
  //---------------------------------------------------------------------

  /**
   * @param unicodeData base64 string of byte array.
   * [16bit Unicode],[16bit Bytes], ...
   * @param numChars
   */
  qrcode.createStringToBytes = function(unicodeData, numChars) {

    // create conversion map.

    var unicodeMap = function() {

      var bin = base64DecodeInputStream(unicodeData);
      var read = function() {
        var b = bin.read();
        if (b == -1) throw 'eof';
        return b;
      };

      var count = 0;
      var unicodeMap = {};
      while (true) {
        var b0 = bin.read();
        if (b0 == -1) break;
        var b1 = read();
        var b2 = read();
        var b3 = read();
        var k = String.fromCharCode( (b0 << 8) | b1);
        var v = (b2 << 8) | b3;
        unicodeMap[k] = v;
        count += 1;
      }
      if (count != numChars) {
        throw count + ' != ' + numChars;
      }

      return unicodeMap;
    }();

    var unknownChar = '?'.charCodeAt(0);

    return function(s) {
      var bytes = [];
      for (var i = 0; i < s.length; i += 1) {
        var c = s.charCodeAt(i);
        if (c < 128) {
          bytes.push(c);
        } else {
          var b = unicodeMap[s.charAt(i)];
          if (typeof b == 'number') {
            if ( (b & 0xff) == b) {
              // 1byte
              bytes.push(b);
            } else {
              // 2bytes
              bytes.push(b >>> 8);
              bytes.push(b & 0xff);
            }
          } else {
            bytes.push(unknownChar);
          }
        }
      }
      return bytes;
    };
  };

  //---------------------------------------------------------------------
  // QRMode
  //---------------------------------------------------------------------

  var QRMode = {
    MODE_NUMBER :    1 << 0,
    MODE_ALPHA_NUM : 1 << 1,
    MODE_8BIT_BYTE : 1 << 2,
    MODE_KANJI :     1 << 3
  };

  //---------------------------------------------------------------------
  // QRErrorCorrectionLevel
  //---------------------------------------------------------------------

  var QRErrorCorrectionLevel = {
    L : 1,
    M : 0,
    Q : 3,
    H : 2
  };

  //---------------------------------------------------------------------
  // QRMaskPattern
  //---------------------------------------------------------------------

  var QRMaskPattern = {
    PATTERN000 : 0,
    PATTERN001 : 1,
    PATTERN010 : 2,
    PATTERN011 : 3,
    PATTERN100 : 4,
    PATTERN101 : 5,
    PATTERN110 : 6,
    PATTERN111 : 7
  };

  //---------------------------------------------------------------------
  // QRUtil
  //---------------------------------------------------------------------

  var QRUtil = function() {

    var PATTERN_POSITION_TABLE = [
      [],
      [6, 18],
      [6, 22],
      [6, 26],
      [6, 30],
      [6, 34],
      [6, 22, 38],
      [6, 24, 42],
      [6, 26, 46],
      [6, 28, 50],
      [6, 30, 54],
      [6, 32, 58],
      [6, 34, 62],
      [6, 26, 46, 66],
      [6, 26, 48, 70],
      [6, 26, 50, 74],
      [6, 30, 54, 78],
      [6, 30, 56, 82],
      [6, 30, 58, 86],
      [6, 34, 62, 90],
      [6, 28, 50, 72, 94],
      [6, 26, 50, 74, 98],
      [6, 30, 54, 78, 102],
      [6, 28, 54, 80, 106],
      [6, 32, 58, 84, 110],
      [6, 30, 58, 86, 114],
      [6, 34, 62, 90, 118],
      [6, 26, 50, 74, 98, 122],
      [6, 30, 54, 78, 102, 126],
      [6, 26, 52, 78, 104, 130],
      [6, 30, 56, 82, 108, 134],
      [6, 34, 60, 86, 112, 138],
      [6, 30, 58, 86, 114, 142],
      [6, 34, 62, 90, 118, 146],
      [6, 30, 54, 78, 102, 126, 150],
      [6, 24, 50, 76, 102, 128, 154],
      [6, 28, 54, 80, 106, 132, 158],
      [6, 32, 58, 84, 110, 136, 162],
      [6, 26, 54, 82, 110, 138, 166],
      [6, 30, 58, 86, 114, 142, 170]
    ];
    var G15 = (1 << 10) | (1 << 8) | (1 << 5) | (1 << 4) | (1 << 2) | (1 << 1) | (1 << 0);
    var G18 = (1 << 12) | (1 << 11) | (1 << 10) | (1 << 9) | (1 << 8) | (1 << 5) | (1 << 2) | (1 << 0);
    var G15_MASK = (1 << 14) | (1 << 12) | (1 << 10) | (1 << 4) | (1 << 1);

    var _this = {};

    var getBCHDigit = function(data) {
      var digit = 0;
      while (data != 0) {
        digit += 1;
        data >>>= 1;
      }
      return digit;
    };

    _this.getBCHTypeInfo = function(data) {
      var d = data << 10;
      while (getBCHDigit(d) - getBCHDigit(G15) >= 0) {
        d ^= (G15 << (getBCHDigit(d) - getBCHDigit(G15) ) );
      }
      return ( (data << 10) | d) ^ G15_MASK;
    };

    _this.getBCHTypeNumber = function(data) {
      var d = data << 12;
      while (getBCHDigit(d) - getBCHDigit(G18) >= 0) {
        d ^= (G18 << (getBCHDigit(d) - getBCHDigit(G18) ) );
      }
      return (data << 12) | d;
    };

    _this.getPatternPosition = function(typeNumber) {
      return PATTERN_POSITION_TABLE[typeNumber - 1];
    };

    _this.getMaskFunction = function(maskPattern) {

      switch (maskPattern) {

      case QRMaskPattern.PATTERN000 :
        return function(i, j) { return (i + j) % 2 == 0; };
      case QRMaskPattern.PATTERN001 :
        return function(i, j) { return i % 2 == 0; };
      case QRMaskPattern.PATTERN010 :
        return function(i, j) { return j % 3 == 0; };
      case QRMaskPattern.PATTERN011 :
        return function(i, j) { return (i + j) % 3 == 0; };
      case QRMaskPattern.PATTERN100 :
        return function(i, j) { return (Math.floor(i / 2) + Math.floor(j / 3) ) % 2 == 0; };
      case QRMaskPattern.PATTERN101 :
        return function(i, j) { return (i * j) % 2 + (i * j) % 3 == 0; };
      case QRMaskPattern.PATTERN110 :
        return function(i, j) { return ( (i * j) % 2 + (i * j) % 3) % 2 == 0; };
      case QRMaskPattern.PATTERN111 :
        return function(i, j) { return ( (i * j) % 3 + (i + j) % 2) % 2 == 0; };

      default :
        throw 'bad maskPattern:' + maskPattern;
      }
    };

    _this.getErrorCorrectPolynomial = function(errorCorrectLength) {
      var a = qrPolynomial([1], 0);
      for (var i = 0; i < errorCorrectLength; i += 1) {
        a = a.multiply(qrPolynomial([1, QRMath.gexp(i)], 0) );
      }
      return a;
    };

    _this.getLengthInBits = function(mode, type) {

      if (1 <= type && type < 10) {

        // 1 - 9

        switch(mode) {
        case QRMode.MODE_NUMBER    : return 10;
        case QRMode.MODE_ALPHA_NUM : return 9;
        case QRMode.MODE_8BIT_BYTE : return 8;
        case QRMode.MODE_KANJI     : return 8;
        default :
          throw 'mode:' + mode;
        }

      } else if (type < 27) {

        // 10 - 26

        switch(mode) {
        case QRMode.MODE_NUMBER    : return 12;
        case QRMode.MODE_ALPHA_NUM : return 11;
        case QRMode.MODE_8BIT_BYTE : return 16;
        case QRMode.MODE_KANJI     : return 10;
        default :
          throw 'mode:' + mode;
        }

      } else if (type < 41) {

        // 27 - 40

        switch(mode) {
        case QRMode.MODE_NUMBER    : return 14;
        case QRMode.MODE_ALPHA_NUM : return 13;
        case QRMode.MODE_8BIT_BYTE : return 16;
        case QRMode.MODE_KANJI     : return 12;
        default :
          throw 'mode:' + mode;
        }

      } else {
        throw 'type:' + type;
      }
    };

    _this.getLostPoint = function(qrcode) {

      var moduleCount = qrcode.getModuleCount();

      var lostPoint = 0;

      // LEVEL1

      for (var row = 0; row < moduleCount; row += 1) {
        for (var col = 0; col < moduleCount; col += 1) {

          var sameCount = 0;
          var dark = qrcode.isDark(row, col);

          for (var r = -1; r <= 1; r += 1) {

            if (row + r < 0 || moduleCount <= row + r) {
              continue;
            }

            for (var c = -1; c <= 1; c += 1) {

              if (col + c < 0 || moduleCount <= col + c) {
                continue;
              }

              if (r == 0 && c == 0) {
                continue;
              }

              if (dark == qrcode.isDark(row + r, col + c) ) {
                sameCount += 1;
              }
            }
          }

          if (sameCount > 5) {
            lostPoint += (3 + sameCount - 5);
          }
        }
      };

      // LEVEL2

      for (var row = 0; row < moduleCount - 1; row += 1) {
        for (var col = 0; col < moduleCount - 1; col += 1) {
          var count = 0;
          if (qrcode.isDark(row, col) ) count += 1;
          if (qrcode.isDark(row + 1, col) ) count += 1;
          if (qrcode.isDark(row, col + 1) ) count += 1;
          if (qrcode.isDark(row + 1, col + 1) ) count += 1;
          if (count == 0 || count == 4) {
            lostPoint += 3;
          }
        }
      }

      // LEVEL3

      for (var row = 0; row < moduleCount; row += 1) {
        for (var col = 0; col < moduleCount - 6; col += 1) {
          if (qrcode.isDark(row, col)
              && !qrcode.isDark(row, col + 1)
              &&  qrcode.isDark(row, col + 2)
              &&  qrcode.isDark(row, col + 3)
              &&  qrcode.isDark(row, col + 4)
              && !qrcode.isDark(row, col + 5)
              &&  qrcode.isDark(row, col + 6) ) {
            lostPoint += 40;
          }
        }
      }

      for (var col = 0; col < moduleCount; col += 1) {
        for (var row = 0; row < moduleCount - 6; row += 1) {
          if (qrcode.isDark(row, col)
              && !qrcode.isDark(row + 1, col)
              &&  qrcode.isDark(row + 2, col)
              &&  qrcode.isDark(row + 3, col)
              &&  qrcode.isDark(row + 4, col)
              && !qrcode.isDark(row + 5, col)
              &&  qrcode.isDark(row + 6, col) ) {
            lostPoint += 40;
          }
        }
      }

      // LEVEL4

      var darkCount = 0;

      for (var col = 0; col < moduleCount; col += 1) {
        for (var row = 0; row < moduleCount; row += 1) {
          if (qrcode.isDark(row, col) ) {
            darkCount += 1;
          }
        }
      }

      var ratio = Math.abs(100 * darkCount / moduleCount / moduleCount - 50) / 5;
      lostPoint += ratio * 10;

      return lostPoint;
    };

    return _this;
  }();

  //---------------------------------------------------------------------
  // QRMath
  //---------------------------------------------------------------------

  var QRMath = function() {

    var EXP_TABLE = new Array(256);
    var LOG_TABLE = new Array(256);

    // initialize tables
    for (var i = 0; i < 8; i += 1) {
      EXP_TABLE[i] = 1 << i;
    }
    for (var i = 8; i < 256; i += 1) {
      EXP_TABLE[i] = EXP_TABLE[i - 4]
        ^ EXP_TABLE[i - 5]
        ^ EXP_TABLE[i - 6]
        ^ EXP_TABLE[i - 8];
    }
    for (var i = 0; i < 255; i += 1) {
      LOG_TABLE[EXP_TABLE[i] ] = i;
    }

    var _this = {};

    _this.glog = function(n) {

      if (n < 1) {
        throw 'glog(' + n + ')';
      }

      return LOG_TABLE[n];
    };

    _this.gexp = function(n) {

      while (n < 0) {
        n += 255;
      }

      while (n >= 256) {
        n -= 255;
      }

      return EXP_TABLE[n];
    };

    return _this;
  }();

  //---------------------------------------------------------------------
  // qrPolynomial
  //---------------------------------------------------------------------

  function qrPolynomial(num, shift) {

    if (typeof num.length == 'undefined') {
      throw num.length + '/' + shift;
    }

    var _num = function() {
      var offset = 0;
      while (offset < num.length && num[offset] == 0) {
        offset += 1;
      }
      var _num = new Array(num.length - offset + shift);
      for (var i = 0; i < num.length - offset; i += 1) {
        _num[i] = num[i + offset];
      }
      return _num;
    }();

    var _this = {};

    _this.getAt = function(index) {
      return _num[index];
    };

    _this.getLength = function() {
      return _num.length;
    };

    _this.multiply = function(e) {

      var num = new Array(_this.getLength() + e.getLength() - 1);

      for (var i = 0; i < _this.getLength(); i += 1) {
        for (var j = 0; j < e.getLength(); j += 1) {
          num[i + j] ^= QRMath.gexp(QRMath.glog(_this.getAt(i) ) + QRMath.glog(e.getAt(j) ) );
        }
      }

      return qrPolynomial(num, 0);
    };

    _this.mod = function(e) {

      if (_this.getLength() - e.getLength() < 0) {
        return _this;
      }

      var ratio = QRMath.glog(_this.getAt(0) ) - QRMath.glog(e.getAt(0) );

      var num = new Array(_this.getLength() );
      for (var i = 0; i < _this.getLength(); i += 1) {
        num[i] = _this.getAt(i);
      }

      for (var i = 0; i < e.getLength(); i += 1) {
        num[i] ^= QRMath.gexp(QRMath.glog(e.getAt(i) ) + ratio);
      }

      // recursive call
      return qrPolynomial(num, 0).mod(e);
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // QRRSBlock
  //---------------------------------------------------------------------

  var QRRSBlock = function() {

    var RS_BLOCK_TABLE = [

      // L
      // M
      // Q
      // H

      // 1
      [1, 26, 19],
      [1, 26, 16],
      [1, 26, 13],
      [1, 26, 9],

      // 2
      [1, 44, 34],
      [1, 44, 28],
      [1, 44, 22],
      [1, 44, 16],

      // 3
      [1, 70, 55],
      [1, 70, 44],
      [2, 35, 17],
      [2, 35, 13],

      // 4
      [1, 100, 80],
      [2, 50, 32],
      [2, 50, 24],
      [4, 25, 9],

      // 5
      [1, 134, 108],
      [2, 67, 43],
      [2, 33, 15, 2, 34, 16],
      [2, 33, 11, 2, 34, 12],

      // 6
      [2, 86, 68],
      [4, 43, 27],
      [4, 43, 19],
      [4, 43, 15],

      // 7
      [2, 98, 78],
      [4, 49, 31],
      [2, 32, 14, 4, 33, 15],
      [4, 39, 13, 1, 40, 14],

      // 8
      [2, 121, 97],
      [2, 60, 38, 2, 61, 39],
      [4, 40, 18, 2, 41, 19],
      [4, 40, 14, 2, 41, 15],

      // 9
      [2, 146, 116],
      [3, 58, 36, 2, 59, 37],
      [4, 36, 16, 4, 37, 17],
      [4, 36, 12, 4, 37, 13],

      // 10
      [2, 86, 68, 2, 87, 69],
      [4, 69, 43, 1, 70, 44],
      [6, 43, 19, 2, 44, 20],
      [6, 43, 15, 2, 44, 16],

      // 11
      [4, 101, 81],
      [1, 80, 50, 4, 81, 51],
      [4, 50, 22, 4, 51, 23],
      [3, 36, 12, 8, 37, 13],

      // 12
      [2, 116, 92, 2, 117, 93],
      [6, 58, 36, 2, 59, 37],
      [4, 46, 20, 6, 47, 21],
      [7, 42, 14, 4, 43, 15],

      // 13
      [4, 133, 107],
      [8, 59, 37, 1, 60, 38],
      [8, 44, 20, 4, 45, 21],
      [12, 33, 11, 4, 34, 12],

      // 14
      [3, 145, 115, 1, 146, 116],
      [4, 64, 40, 5, 65, 41],
      [11, 36, 16, 5, 37, 17],
      [11, 36, 12, 5, 37, 13],

      // 15
      [5, 109, 87, 1, 110, 88],
      [5, 65, 41, 5, 66, 42],
      [5, 54, 24, 7, 55, 25],
      [11, 36, 12, 7, 37, 13],

      // 16
      [5, 122, 98, 1, 123, 99],
      [7, 73, 45, 3, 74, 46],
      [15, 43, 19, 2, 44, 20],
      [3, 45, 15, 13, 46, 16],

      // 17
      [1, 135, 107, 5, 136, 108],
      [10, 74, 46, 1, 75, 47],
      [1, 50, 22, 15, 51, 23],
      [2, 42, 14, 17, 43, 15],

      // 18
      [5, 150, 120, 1, 151, 121],
      [9, 69, 43, 4, 70, 44],
      [17, 50, 22, 1, 51, 23],
      [2, 42, 14, 19, 43, 15],

      // 19
      [3, 141, 113, 4, 142, 114],
      [3, 70, 44, 11, 71, 45],
      [17, 47, 21, 4, 48, 22],
      [9, 39, 13, 16, 40, 14],

      // 20
      [3, 135, 107, 5, 136, 108],
      [3, 67, 41, 13, 68, 42],
      [15, 54, 24, 5, 55, 25],
      [15, 43, 15, 10, 44, 16],

      // 21
      [4, 144, 116, 4, 145, 117],
      [17, 68, 42],
      [17, 50, 22, 6, 51, 23],
      [19, 46, 16, 6, 47, 17],

      // 22
      [2, 139, 111, 7, 140, 112],
      [17, 74, 46],
      [7, 54, 24, 16, 55, 25],
      [34, 37, 13],

      // 23
      [4, 151, 121, 5, 152, 122],
      [4, 75, 47, 14, 76, 48],
      [11, 54, 24, 14, 55, 25],
      [16, 45, 15, 14, 46, 16],

      // 24
      [6, 147, 117, 4, 148, 118],
      [6, 73, 45, 14, 74, 46],
      [11, 54, 24, 16, 55, 25],
      [30, 46, 16, 2, 47, 17],

      // 25
      [8, 132, 106, 4, 133, 107],
      [8, 75, 47, 13, 76, 48],
      [7, 54, 24, 22, 55, 25],
      [22, 45, 15, 13, 46, 16],

      // 26
      [10, 142, 114, 2, 143, 115],
      [19, 74, 46, 4, 75, 47],
      [28, 50, 22, 6, 51, 23],
      [33, 46, 16, 4, 47, 17],

      // 27
      [8, 152, 122, 4, 153, 123],
      [22, 73, 45, 3, 74, 46],
      [8, 53, 23, 26, 54, 24],
      [12, 45, 15, 28, 46, 16],

      // 28
      [3, 147, 117, 10, 148, 118],
      [3, 73, 45, 23, 74, 46],
      [4, 54, 24, 31, 55, 25],
      [11, 45, 15, 31, 46, 16],

      // 29
      [7, 146, 116, 7, 147, 117],
      [21, 73, 45, 7, 74, 46],
      [1, 53, 23, 37, 54, 24],
      [19, 45, 15, 26, 46, 16],

      // 30
      [5, 145, 115, 10, 146, 116],
      [19, 75, 47, 10, 76, 48],
      [15, 54, 24, 25, 55, 25],
      [23, 45, 15, 25, 46, 16],

      // 31
      [13, 145, 115, 3, 146, 116],
      [2, 74, 46, 29, 75, 47],
      [42, 54, 24, 1, 55, 25],
      [23, 45, 15, 28, 46, 16],

      // 32
      [17, 145, 115],
      [10, 74, 46, 23, 75, 47],
      [10, 54, 24, 35, 55, 25],
      [19, 45, 15, 35, 46, 16],

      // 33
      [17, 145, 115, 1, 146, 116],
      [14, 74, 46, 21, 75, 47],
      [29, 54, 24, 19, 55, 25],
      [11, 45, 15, 46, 46, 16],

      // 34
      [13, 145, 115, 6, 146, 116],
      [14, 74, 46, 23, 75, 47],
      [44, 54, 24, 7, 55, 25],
      [59, 46, 16, 1, 47, 17],

      // 35
      [12, 151, 121, 7, 152, 122],
      [12, 75, 47, 26, 76, 48],
      [39, 54, 24, 14, 55, 25],
      [22, 45, 15, 41, 46, 16],

      // 36
      [6, 151, 121, 14, 152, 122],
      [6, 75, 47, 34, 76, 48],
      [46, 54, 24, 10, 55, 25],
      [2, 45, 15, 64, 46, 16],

      // 37
      [17, 152, 122, 4, 153, 123],
      [29, 74, 46, 14, 75, 47],
      [49, 54, 24, 10, 55, 25],
      [24, 45, 15, 46, 46, 16],

      // 38
      [4, 152, 122, 18, 153, 123],
      [13, 74, 46, 32, 75, 47],
      [48, 54, 24, 14, 55, 25],
      [42, 45, 15, 32, 46, 16],

      // 39
      [20, 147, 117, 4, 148, 118],
      [40, 75, 47, 7, 76, 48],
      [43, 54, 24, 22, 55, 25],
      [10, 45, 15, 67, 46, 16],

      // 40
      [19, 148, 118, 6, 149, 119],
      [18, 75, 47, 31, 76, 48],
      [34, 54, 24, 34, 55, 25],
      [20, 45, 15, 61, 46, 16]
    ];

    var qrRSBlock = function(totalCount, dataCount) {
      var _this = {};
      _this.totalCount = totalCount;
      _this.dataCount = dataCount;
      return _this;
    };

    var _this = {};

    var getRsBlockTable = function(typeNumber, errorCorrectionLevel) {

      switch(errorCorrectionLevel) {
      case QRErrorCorrectionLevel.L :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 0];
      case QRErrorCorrectionLevel.M :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 1];
      case QRErrorCorrectionLevel.Q :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 2];
      case QRErrorCorrectionLevel.H :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 3];
      default :
        return undefined;
      }
    };

    _this.getRSBlocks = function(typeNumber, errorCorrectionLevel) {

      var rsBlock = getRsBlockTable(typeNumber, errorCorrectionLevel);

      if (typeof rsBlock == 'undefined') {
        throw 'bad rs block @ typeNumber:' + typeNumber +
            '/errorCorrectionLevel:' + errorCorrectionLevel;
      }

      var length = rsBlock.length / 3;

      var list = [];

      for (var i = 0; i < length; i += 1) {

        var count = rsBlock[i * 3 + 0];
        var totalCount = rsBlock[i * 3 + 1];
        var dataCount = rsBlock[i * 3 + 2];

        for (var j = 0; j < count; j += 1) {
          list.push(qrRSBlock(totalCount, dataCount) );
        }
      }

      return list;
    };

    return _this;
  }();

  //---------------------------------------------------------------------
  // qrBitBuffer
  //---------------------------------------------------------------------

  var qrBitBuffer = function() {

    var _buffer = [];
    var _length = 0;

    var _this = {};

    _this.getBuffer = function() {
      return _buffer;
    };

    _this.getAt = function(index) {
      var bufIndex = Math.floor(index / 8);
      return ( (_buffer[bufIndex] >>> (7 - index % 8) ) & 1) == 1;
    };

    _this.put = function(num, length) {
      for (var i = 0; i < length; i += 1) {
        _this.putBit( ( (num >>> (length - i - 1) ) & 1) == 1);
      }
    };

    _this.getLengthInBits = function() {
      return _length;
    };

    _this.putBit = function(bit) {

      var bufIndex = Math.floor(_length / 8);
      if (_buffer.length <= bufIndex) {
        _buffer.push(0);
      }

      if (bit) {
        _buffer[bufIndex] |= (0x80 >>> (_length % 8) );
      }

      _length += 1;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qrNumber
  //---------------------------------------------------------------------

  var qrNumber = function(data) {

    var _mode = QRMode.MODE_NUMBER;
    var _data = data;

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return _data.length;
    };

    _this.write = function(buffer) {

      var data = _data;

      var i = 0;

      while (i + 2 < data.length) {
        buffer.put(strToNum(data.substring(i, i + 3) ), 10);
        i += 3;
      }

      if (i < data.length) {
        if (data.length - i == 1) {
          buffer.put(strToNum(data.substring(i, i + 1) ), 4);
        } else if (data.length - i == 2) {
          buffer.put(strToNum(data.substring(i, i + 2) ), 7);
        }
      }
    };

    var strToNum = function(s) {
      var num = 0;
      for (var i = 0; i < s.length; i += 1) {
        num = num * 10 + chatToNum(s.charAt(i) );
      }
      return num;
    };

    var chatToNum = function(c) {
      if ('0' <= c && c <= '9') {
        return c.charCodeAt(0) - '0'.charCodeAt(0);
      }
      throw 'illegal char :' + c;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qrAlphaNum
  //---------------------------------------------------------------------

  var qrAlphaNum = function(data) {

    var _mode = QRMode.MODE_ALPHA_NUM;
    var _data = data;

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return _data.length;
    };

    _this.write = function(buffer) {

      var s = _data;

      var i = 0;

      while (i + 1 < s.length) {
        buffer.put(
          getCode(s.charAt(i) ) * 45 +
          getCode(s.charAt(i + 1) ), 11);
        i += 2;
      }

      if (i < s.length) {
        buffer.put(getCode(s.charAt(i) ), 6);
      }
    };

    var getCode = function(c) {

      if ('0' <= c && c <= '9') {
        return c.charCodeAt(0) - '0'.charCodeAt(0);
      } else if ('A' <= c && c <= 'Z') {
        return c.charCodeAt(0) - 'A'.charCodeAt(0) + 10;
      } else {
        switch (c) {
        case ' ' : return 36;
        case '$' : return 37;
        case '%' : return 38;
        case '*' : return 39;
        case '+' : return 40;
        case '-' : return 41;
        case '.' : return 42;
        case '/' : return 43;
        case ':' : return 44;
        default :
          throw 'illegal char :' + c;
        }
      }
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qr8BitByte
  //---------------------------------------------------------------------

  var qr8BitByte = function(data) {

    var _mode = QRMode.MODE_8BIT_BYTE;
    var _data = data;
    var _bytes = qrcode.stringToBytes(data);

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return _bytes.length;
    };

    _this.write = function(buffer) {
      for (var i = 0; i < _bytes.length; i += 1) {
        buffer.put(_bytes[i], 8);
      }
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qrKanji
  //---------------------------------------------------------------------

  var qrKanji = function(data) {

    var _mode = QRMode.MODE_KANJI;
    var _data = data;

    var stringToBytes = qrcode.stringToBytesFuncs['SJIS'];
    if (!stringToBytes) {
      throw 'sjis not supported.';
    }
    !function(c, code) {
      // self test for sjis support.
      var test = stringToBytes(c);
      if (test.length != 2 || ( (test[0] << 8) | test[1]) != code) {
        throw 'sjis not supported.';
      }
    }('\u53cb', 0x9746);

    var _bytes = stringToBytes(data);

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return ~~(_bytes.length / 2);
    };

    _this.write = function(buffer) {

      var data = _bytes;

      var i = 0;

      while (i + 1 < data.length) {

        var c = ( (0xff & data[i]) << 8) | (0xff & data[i + 1]);

        if (0x8140 <= c && c <= 0x9FFC) {
          c -= 0x8140;
        } else if (0xE040 <= c && c <= 0xEBBF) {
          c -= 0xC140;
        } else {
          throw 'illegal char at ' + (i + 1) + '/' + c;
        }

        c = ( (c >>> 8) & 0xff) * 0xC0 + (c & 0xff);

        buffer.put(c, 13);

        i += 2;
      }

      if (i < data.length) {
        throw 'illegal char at ' + (i + 1);
      }
    };

    return _this;
  };

  //=====================================================================
  // GIF Support etc.
  //

  //---------------------------------------------------------------------
  // byteArrayOutputStream
  //---------------------------------------------------------------------

  var byteArrayOutputStream = function() {

    var _bytes = [];

    var _this = {};

    _this.writeByte = function(b) {
      _bytes.push(b & 0xff);
    };

    _this.writeShort = function(i) {
      _this.writeByte(i);
      _this.writeByte(i >>> 8);
    };

    _this.writeBytes = function(b, off, len) {
      off = off || 0;
      len = len || b.length;
      for (var i = 0; i < len; i += 1) {
        _this.writeByte(b[i + off]);
      }
    };

    _this.writeString = function(s) {
      for (var i = 0; i < s.length; i += 1) {
        _this.writeByte(s.charCodeAt(i) );
      }
    };

    _this.toByteArray = function() {
      return _bytes;
    };

    _this.toString = function() {
      var s = '';
      s += '[';
      for (var i = 0; i < _bytes.length; i += 1) {
        if (i > 0) {
          s += ',';
        }
        s += _bytes[i];
      }
      s += ']';
      return s;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // base64EncodeOutputStream
  //---------------------------------------------------------------------

  var base64EncodeOutputStream = function() {

    var _buffer = 0;
    var _buflen = 0;
    var _length = 0;
    var _base64 = '';

    var _this = {};

    var writeEncoded = function(b) {
      _base64 += String.fromCharCode(encode(b & 0x3f) );
    };

    var encode = function(n) {
      if (n < 0) {
        // error.
      } else if (n < 26) {
        return 0x41 + n;
      } else if (n < 52) {
        return 0x61 + (n - 26);
      } else if (n < 62) {
        return 0x30 + (n - 52);
      } else if (n == 62) {
        return 0x2b;
      } else if (n == 63) {
        return 0x2f;
      }
      throw 'n:' + n;
    };

    _this.writeByte = function(n) {

      _buffer = (_buffer << 8) | (n & 0xff);
      _buflen += 8;
      _length += 1;

      while (_buflen >= 6) {
        writeEncoded(_buffer >>> (_buflen - 6) );
        _buflen -= 6;
      }
    };

    _this.flush = function() {

      if (_buflen > 0) {
        writeEncoded(_buffer << (6 - _buflen) );
        _buffer = 0;
        _buflen = 0;
      }

      if (_length % 3 != 0) {
        // padding
        var padlen = 3 - _length % 3;
        for (var i = 0; i < padlen; i += 1) {
          _base64 += '=';
        }
      }
    };

    _this.toString = function() {
      return _base64;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // base64DecodeInputStream
  //---------------------------------------------------------------------

  var base64DecodeInputStream = function(str) {

    var _str = str;
    var _pos = 0;
    var _buffer = 0;
    var _buflen = 0;

    var _this = {};

    _this.read = function() {

      while (_buflen < 8) {

        if (_pos >= _str.length) {
          if (_buflen == 0) {
            return -1;
          }
          throw 'unexpected end of file./' + _buflen;
        }

        var c = _str.charAt(_pos);
        _pos += 1;

        if (c == '=') {
          _buflen = 0;
          return -1;
        } else if (c.match(/^\s$/) ) {
          // ignore if whitespace.
          continue;
        }

        _buffer = (_buffer << 6) | decode(c.charCodeAt(0) );
        _buflen += 6;
      }

      var n = (_buffer >>> (_buflen - 8) ) & 0xff;
      _buflen -= 8;
      return n;
    };

    var decode = function(c) {
      if (0x41 <= c && c <= 0x5a) {
        return c - 0x41;
      } else if (0x61 <= c && c <= 0x7a) {
        return c - 0x61 + 26;
      } else if (0x30 <= c && c <= 0x39) {
        return c - 0x30 + 52;
      } else if (c == 0x2b) {
        return 62;
      } else if (c == 0x2f) {
        return 63;
      } else {
        throw 'c:' + c;
      }
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // gifImage (B/W)
  //---------------------------------------------------------------------

  var gifImage = function(width, height) {

    var _width = width;
    var _height = height;
    var _data = new Array(width * height);

    var _this = {};

    _this.setPixel = function(x, y, pixel) {
      _data[y * _width + x] = pixel;
    };

    _this.write = function(out) {

      //---------------------------------
      // GIF Signature

      out.writeString('GIF87a');

      //---------------------------------
      // Screen Descriptor

      out.writeShort(_width);
      out.writeShort(_height);

      out.writeByte(0x80); // 2bit
      out.writeByte(0);
      out.writeByte(0);

      //---------------------------------
      // Global Color Map

      // black
      out.writeByte(0x00);
      out.writeByte(0x00);
      out.writeByte(0x00);

      // white
      out.writeByte(0xff);
      out.writeByte(0xff);
      out.writeByte(0xff);

      //---------------------------------
      // Image Descriptor

      out.writeString(',');
      out.writeShort(0);
      out.writeShort(0);
      out.writeShort(_width);
      out.writeShort(_height);
      out.writeByte(0);

      //---------------------------------
      // Local Color Map

      //---------------------------------
      // Raster Data

      var lzwMinCodeSize = 2;
      var raster = getLZWRaster(lzwMinCodeSize);

      out.writeByte(lzwMinCodeSize);

      var offset = 0;

      while (raster.length - offset > 255) {
        out.writeByte(255);
        out.writeBytes(raster, offset, 255);
        offset += 255;
      }

      out.writeByte(raster.length - offset);
      out.writeBytes(raster, offset, raster.length - offset);
      out.writeByte(0x00);

      //---------------------------------
      // GIF Terminator
      out.writeString(';');
    };

    var bitOutputStream = function(out) {

      var _out = out;
      var _bitLength = 0;
      var _bitBuffer = 0;

      var _this = {};

      _this.write = function(data, length) {

        if ( (data >>> length) != 0) {
          throw 'length over';
        }

        while (_bitLength + length >= 8) {
          _out.writeByte(0xff & ( (data << _bitLength) | _bitBuffer) );
          length -= (8 - _bitLength);
          data >>>= (8 - _bitLength);
          _bitBuffer = 0;
          _bitLength = 0;
        }

        _bitBuffer = (data << _bitLength) | _bitBuffer;
        _bitLength = _bitLength + length;
      };

      _this.flush = function() {
        if (_bitLength > 0) {
          _out.writeByte(_bitBuffer);
        }
      };

      return _this;
    };

    var getLZWRaster = function(lzwMinCodeSize) {

      var clearCode = 1 << lzwMinCodeSize;
      var endCode = (1 << lzwMinCodeSize) + 1;
      var bitLength = lzwMinCodeSize + 1;

      // Setup LZWTable
      var table = lzwTable();

      for (var i = 0; i < clearCode; i += 1) {
        table.add(String.fromCharCode(i) );
      }
      table.add(String.fromCharCode(clearCode) );
      table.add(String.fromCharCode(endCode) );

      var byteOut = byteArrayOutputStream();
      var bitOut = bitOutputStream(byteOut);

      // clear code
      bitOut.write(clearCode, bitLength);

      var dataIndex = 0;

      var s = String.fromCharCode(_data[dataIndex]);
      dataIndex += 1;

      while (dataIndex < _data.length) {

        var c = String.fromCharCode(_data[dataIndex]);
        dataIndex += 1;

        if (table.contains(s + c) ) {

          s = s + c;

        } else {

          bitOut.write(table.indexOf(s), bitLength);

          if (table.size() < 0xfff) {

            if (table.size() == (1 << bitLength) ) {
              bitLength += 1;
            }

            table.add(s + c);
          }

          s = c;
        }
      }

      bitOut.write(table.indexOf(s), bitLength);

      // end code
      bitOut.write(endCode, bitLength);

      bitOut.flush();

      return byteOut.toByteArray();
    };

    var lzwTable = function() {

      var _map = {};
      var _size = 0;

      var _this = {};

      _this.add = function(key) {
        if (_this.contains(key) ) {
          throw 'dup key:' + key;
        }
        _map[key] = _size;
        _size += 1;
      };

      _this.size = function() {
        return _size;
      };

      _this.indexOf = function(key) {
        return _map[key];
      };

      _this.contains = function(key) {
        return typeof _map[key] != 'undefined';
      };

      return _this;
    };

    return _this;
  };

  var createDataURL = function(width, height, getPixel) {
    var gif = gifImage(width, height);
    for (var y = 0; y < height; y += 1) {
      for (var x = 0; x < width; x += 1) {
        gif.setPixel(x, y, getPixel(x, y) );
      }
    }

    var b = byteArrayOutputStream();
    gif.write(b);

    var base64 = base64EncodeOutputStream();
    var bytes = b.toByteArray();
    for (var i = 0; i < bytes.length; i += 1) {
      base64.writeByte(bytes[i]);
    }
    base64.flush();

    return 'data:image/gif;base64,' + base64;
  };

  //---------------------------------------------------------------------
  // returns qrcode function.

  return qrcode;
}();

// multibyte support
!function() {

  qrcode.stringToBytesFuncs['UTF-8'] = function(s) {
    // http://stackoverflow.com/questions/18729405/how-to-convert-utf8-string-to-byte-array
    function toUTF8Array(str) {
      var utf8 = [];
      for (var i=0; i < str.length; i++) {
        var charcode = str.charCodeAt(i);
        if (charcode < 0x80) utf8.push(charcode);
        else if (charcode < 0x800) {
          utf8.push(0xc0 | (charcode >> 6),
              0x80 | (charcode & 0x3f));
        }
        else if (charcode < 0xd800 || charcode >= 0xe000) {
          utf8.push(0xe0 | (charcode >> 12),
              0x80 | ((charcode>>6) & 0x3f),
              0x80 | (charcode & 0x3f));
        }
        // surrogate pair
        else {
          i++;
          // UTF-16 encodes 0x10000-0x10FFFF by
          // subtracting 0x10000 and splitting the
          // 20 bits of 0x0-0xFFFFF into two halves
          charcode = 0x10000 + (((charcode & 0x3ff)<<10)
            | (str.charCodeAt(i) & 0x3ff));
          utf8.push(0xf0 | (charcode >>18),
              0x80 | ((charcode>>12) & 0x3f),
              0x80 | ((charcode>>6) & 0x3f),
              0x80 | (charcode & 0x3f));
        }
      }
      return utf8;
    }
    return toUTF8Array(s);
  };

}();

(function (factory) {
  if (typeof define === 'function' && define.amd) {
      define([], factory);
  } else if (typeof exports === 'object') {
      module.exports = factory();
  }
}(function () {
    return qrcode;
}));
;
window.PlayerCard=(()=>{
const modal=document.createElement('dialog')
modal.id='player381'
modal.setAttribute('aria-label','我的名片')
document.body.append(modal)
const host=document.createElement('div')
modal.append(host)
const ui=host.attachShadow({mode:'open'})
const style=document.createElement('style')
style.textContent=`#player381{border:0;border-radius:26px;background:#f7f4ff;width:min(96vw,720px);max-width:96vw;max-height:94dvh;overflow:auto;padding:0;color:#382953;box-shadow:0 16px 60px #25144650}#player381[open].wide{width:min(96vw,1120px)}#player381::backdrop{background:#22113da8}#nick381{display:block;font:800 13px system-ui;color:#6844aa;max-width:12em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}header #scoreFace{overflow:hidden;position:relative}header #scoreFace img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#f3e7ff}header #scoreFace img+img{inset:auto 0 0 auto;width:49%;height:65%;background:none}`
document.head.append(style)
const css=`<style>
*{box-sizing:border-box}div,button,input{font:700 16px system-ui,sans-serif}button{color:#593e86;background:white;border:none;border-radius:24px;padding:11px 16px;cursor:pointer;box-shadow:0 3px #e3d8f8;min-height:44px}button.on{background:#7049c2;color:white;box-shadow:0 3px #4f309b}button:disabled{opacity:.55;cursor:default}button:active{transform:translateY(2px)}
.top,.row,.tabs,.stats{display:flex;align-items:center;justify-content:space-between;gap:9px;flex-wrap:wrap}.top{padding:14px;position:sticky;top:0;background:#f7f4ff;z-index:3}.top b{font-size:21px}
.wrap{padding:4px 17px 20px}.card,.panel{padding:9px;background:white;border-radius:24px;box-shadow:0 4px #dcd0f6;min-width:0}.scene{border-radius:18px;aspect-ratio:1.96;position:relative;overflow:hidden;isolation:isolate;container-type:inline-size;text-align:left;border:5px solid var(--line);background:var(--sky);color:var(--ink)}
.scene:before{content:'';position:absolute;inset:6px;border:2px solid #ffffff99;border-radius:12px;z-index:1;pointer-events:none}.scene svg{position:absolute;inset:0;width:100%;height:100%;z-index:-2}.name{font-size:var(--size);white-space:nowrap;font-weight:1000;line-height:1.2;color:inherit;display:block;max-width:45cqw;overflow:hidden;margin:3cqw 0;padding:0;background:none;box-shadow:none;min-height:0;border-radius:0;text-align:left}.copy{position:absolute;left:6%;top:12%;font-size:3cqw}.copy small{letter-spacing:.25em}.title{font-size:3cqw;color:#753f58;background:#fff9e9;padding:1cqw 2cqw;border-radius:30px}.copy p{margin:5cqw 0;font-size:3.65cqw}.art{position:absolute;right:3%;bottom:4%;height:91%;width:45%;object-fit:contain;filter:drop-shadow(1px 2px 0 white);z-index:-1}.girl{height:100%;width:52%;right:0;bottom:0;object-fit:cover;mask-image:linear-gradient(90deg,transparent,#000 22%)}.girl+.art{width:23%;height:56%;right:32%}.dress{position:absolute;right:0;bottom:0;width:49%;height:98%;object-fit:contain;background:center bottom/contain no-repeat}.dress img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;object-position:center bottom}.dress .fabric{clip-path:polygon(25% 28%,55% 54%,65% 92%,31% 94%,19% 49%);filter:hue-rotate(var(--h))}
.row{margin:14px 6px;padding:12px 15px;border-radius:15px;background:#f1ebff;color:#634497}.stats{margin:18px 0;flex-wrap:nowrap;gap:0}.stats span{width:25%;font-size:14px;text-align:center}.stats span+span{border-left:1px solid #e7dff4}.stats b{display:block;font-size:23px}footer{border-top:2px dashed #e6deef;padding:15px 4px 5px;text-align:center}footer button{margin:5px}small{font-size:.84em}.edit{display:grid;grid-template-columns:44% 1fr;gap:18px;align-items:start}.panel{padding:14px}.tabs{gap:5px;margin-bottom:14px}.tabs button{flex:1;padding:8px 3px;font-size:15px}.choices{display:grid;grid-template-columns:repeat(2,1fr);gap:10px;max-height:48dvh;overflow:auto;padding:4px 3px 9px}.choices button{background:#f6f4fe;border-radius:16px;padding:10px 4px;overflow-wrap:anywhere}.choices .sel{outline:3px solid #8553d7;background:#efe5ff}.pets{grid-template-columns:repeat(4,minmax(0,1fr))}.pets img{width:100%;height:84px;object-fit:contain;display:block}.pets button{font-size:13px}.locked img{filter:brightness(0);opacity:.18}.note{text-align:center;color:#745b91;font-size:14px;margin:13px 0}.panel input{width:100%;border:2px solid #d6c8ee;border-radius:14px;padding:12px;color:#432663}.fx{position:absolute;inset:auto 0 5% 0;pointer-events:none;color:#ffd759;font-size:4cqw;animation:float 4s infinite linear;white-space:pre;z-index:1}.rainbow{animation:glow 5s infinite alternate}@keyframes glow{0%{border-color:#ff91c7}50%{border-color:#56ccd8}100%{border-color:#ffc85f}}@keyframes float{from{transform:translateY(50%);opacity:0}30%,70%{opacity:1}to{transform:translateY(-43cqw);opacity:0}}@media(prefers-reduced-motion:reduce){*{animation:none!important}}
@media(max-width:800px){.edit{display:block}.panel{margin-top:14px}.choices{max-height:36dvh}.pets img{height:54px}.pets{grid-template-columns:repeat(3,minmax(0,1fr))}.top{padding:10px}.wrap{padding:2px 9px 14px}.stats span{font-size:11px}.stats b{font-size:18px}button{font-size:14px;padding:9px 11px}.tabs button{font-size:13px}.row{font-size:14px;padding:8px;margin:10px 0}.top b{font-size:17px}.scene{border-width:3px}.card{padding:6px}.panel{padding:10px}.name{margin:2.4cqw 0}.stats span{overflow-wrap:anywhere}.stats b{font-size:16px}.edit .card{max-width:490px;margin:auto}}
</style>`
const groups=['mode','bg','frame','fx','title','msg']
const choices={
 mode:['MIYA','夥伴','合照'], bg:['海島夕陽','櫻花花園','銀河星空','夢幻城堡'],
 frame:['白色','水晶','皇家金冠','彩虹流光'],fx:['無特效','閃耀星光','飄浮愛心'],
 title:['星球探險家','闖關小達人','七日之星','詞語收藏家'],msg:['一起去冒險吧！','今天也一起加油！','我們一起闖關吧！','很高興認識你！','下一關見！','每天進步一點點！']}
const prices={bg:[0,100,150,200],frame:[0,150,250,300],fx:[0,200,200]}
const nicknames='草莓布丁 棉花糖 甜甜圈 小星星 星際勇者 閃電隊長 超級英雄 小老虎 開心兔兔 彩虹貓咪 藍色小鯨魚'.split(' ')
const valid=n=>typeof n==='string'&&/^[\p{Script=Han}A-Za-z0-9]{1,10}$/u.test(n)&&!/(?:\D*\d){7}|https?|www/i.test(n)
const read=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}}
const guest=i=>i===0||Family.allowedGuest(i)
const petName=i=>i<7?Family.guestName(i).split(' ')[0]:Family.guestName(i)
const pic=i=>i<7?'cousins/'+['626.webp','lilo.svg','624.webp','221.webp','625.webp','pleakley.svg','jumba.svg'][i]:Family.cousins[i-7].url
const owned=(k,i)=>!prices[k]?.[i]||Array.isArray(d.cardGoods)&&d.cardGoods.includes(k+i)
function current(){
 const v=d.card381||{},r={nick:valid(v.nick)?v.nick:'MIYA',pet:guest(v.pet)?v.pet:0}
 for(const k of groups)r[k]=Number.isInteger(v[k])&&choices[k][v[k]]&&owned(k,v[k])?v[k]:0
 return r
}
let draft,tab,friend,editing,qr,cache='',rounds,days,look
function refresh(){
 const p=current(),face=get('scoreFace'),id=JSON.stringify(p)
 if(id===cache)return
 cache=id
 let nick=get('nick381')
 if(!nick){nick=document.createElement('span');nick.id='nick381';document.querySelector('header .brand').append(nick)}
 nick.textContent=p.nick
 face.setAttribute('aria-label',p.nick+' 的今日成績與名片')
 face.innerHTML=(p.mode===2?'<img src="mirror.webp" alt="">':'')+(p.mode?'<img src="'+pic(p.pet)+'" alt="">':'')
}
function art(person=draft,wear=d.en.wear,makeup=look,level=Family.level()){
 const {nick,pet,mode,bg,frame,fx,title,msg}=person
 const sky=['#ffe2ea,#ffbc83','#ffeff8,#ffb8d2','#1d245b,#7552bb','#e3ccff,#9fcaff'][bg]
 const line=['white','#63cfe6','#ffc447','#f392ec'][frame]
 const base='data:image/webp;base64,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'
 const hero=mode===0?'<div class="dress" style="--h:'+([0,237,58,293][wear]||0)+'deg"><img alt="MIYA" src="'+base+'"><img class="fabric" alt="" src="'+base+'">'+(makeup?'<img src="'+makeup+'" alt="">':'')+'</div>':(mode===2?'<img class="girl art" src="mirror.webp" alt="MIYA">':'')+'<img class="art" src="'+pic(pet)+'" alt="'+petName(pet)+'">'
 const size=Math.min(10,41/[...nick].reduce((n,x)=>n+(/[a-z0-9]/.test(x)?.75:1),0))
 return `<div class="scene ${frame===3?'rainbow':''}" style="--size:${size}cqw;--ink:${bg===2?'white':'#3c2959'};--line:${line};--sky:linear-gradient(130deg,${sky})">
 <svg viewBox="0 0 600 300" preserveAspectRatio="none"><circle cx="415" cy="162" r="118" fill="#fff7c987"/><path fill="${bg?'#ffffff33':'#4ec8cd'}" d="M0 242Q150 213 305 244T600 217V300H0"/><path fill="${bg?'#ffffff44':'#ffe2ba'}" d="M0 269Q175 241 305 272T600 252V300H0"/>
 ${bg===3?'<text x="240" y="263" font-size="78">🏰</text>':''}
 ${Array.from({length:15},(_,i)=>'<text fill="white" x="'+(280+i*71%295)+'" y="'+(30+i*53%250)+'" font-size="'+(12+i%4*6)+'">'+['✦','🌸','✦','☆'][bg]+'</text>').join('')}</svg>
 ${hero}<div class="copy"><small>${frame===2?'👑':'✦'} MIYA 樂園</small><button class="name" data-a="name" ${friend?'disabled style="opacity:1"':''}>${nick}</button><span class="title">🏅 ${choices.title[title]}</span><p>${choices.msg[msg]}</p></div>
 ${fx?'<span class="fx">'+('　'+(fx===1?'✦':'💗')+'　　 ').repeat(6)+'</span>':''}</div>
 <div class="row"><span>${mode===2?'合照　MIYA ＋ ':mode===1?'夥伴　':'我的夥伴　'}${petName(mode?pet:0)}</span><span>養成 Lv. ${level}</span></div>`
}
const btn=(a,s,on=false,dis=false)=>`<button data-a="${a}" class="${on?'on':''}" ${dis?'disabled':''}>${s}</button>`
function code(){
 const c=read('miya.player380')?.code
 return typeof c==='string'&&/^MY-[A-F0-9]{12}$/.test(c)?c:''
}
function info(){
 const c=code()
 let image=''
 if(c&&qr){const q=qrcode(0,'M');q.addData(Social.link(c));q.make();image='<div>'+q.createImgTag(5,20)+'</div><small>掃描開啟邀請頁，請只分享給認識的人。</small>'}
 return `<div id="socialCount" class="note"></div><div class="stats" ${friend&&!Social.state()?.scores?"hidden style=display:none":""}><span><b>${days} 天</b>🔥 連續學習</span><span><b>${rounds}</b>⭐ 學校＋英文關卡</span><span><b>${Fest.total()}</b>📚 圖鑑收藏</span><span><b>${d.en.owned.length}</b>👗 收藏服裝</span></div>
 ${friend?'<div class="note">好友視角預覽 · 依家長設定顯示</div>':'<footer>'+(c?'<div>好友代碼 · 僅自己可見<br>'+c+'</div>'+image+btn('copy','複製代碼')+btn('share','分享連結')+btn('qr',qr?'收起 QR Code':'顯示 QR Code'):'<small>請家長到「玩家備份與救援碼」啟用備份，取得好友代碼。</small><br>')+btn('friends','好友專區')+btn('edit','編輯名片',true)+'</footer>'}`
}
const eligible=i=>[true,rounds>=1,days>=7||(Array.isArray(d.cardTitles)&&d.cardTitles.includes(2)),d.stars.length>=100][i]
function cost(){return Object.keys(prices).reduce((n,k)=>n+(owned(k,draft[k])?0:prices[k][draft[k]]),0)}
function panel(){
 const t=groups.indexOf(tab)
 let s='<div class="tabs">'+['主角','背景','外框','特效','稱號','問候'].map((x,i)=>btn('tab:'+groups[i],x,i===t)).join('')+'</div>'
 if(tab==='name')return s+`<p>玩家暱稱</p><input id="nick" aria-label="玩家暱稱" value="${draft.nick}" maxlength="20" ${d.profile.nickLocked?'disabled':''}><div class="note" id="count">${[...draft.nick].length} / 10</div><p class="note">${d.profile.nickLocked?'家長已鎖定暱稱':'中文、英文或數字。請勿使用真名或聯絡方式。'}</p>${btn('random','🎲 隨機暱稱',false,d.profile.nickLocked)} ${btn('apply','套用暱稱',true,d.profile.nickLocked)}`
 if(tab==='mode'){
 s+='<div class="tabs">'+choices.mode.map((v,i)=>btn('pick:'+i,v,draft.mode===i)).join('')+'</div>'
 if(!draft.mode)return s+'<p>使用小屋的 MIYA 造型與妝容。</p>'
 return s+'<div class="choices pets">'+Array.from({length:7+Family.cousins.length},(_,i)=>`<button data-a="pet:${i}" class="${i===draft.pet?'sel':''} ${guest(i)?'':'locked'}"><img loading="lazy" src="${pic(i)}" alt="">${guest(i)?'':'🔒 '}${petName(i)}</button>`).join('')+'</div><div class="note">'+(guest(draft.pet)?'已取得的夥伴可免費更換':draft.pet<=6?'養成等級達 Lv. '+draft.pet*5+' 解鎖':'取得強霸後累計餵食 '+(draft.pet-6)*10+' 顆蘋果解鎖')+'</div>'
 }
 return s+'<div class="choices">'+choices[tab].map((v,i)=>`<button class="${draft[tab]===i?'sel':''}" data-a="pick:${i}">${v}${tab==='title'&&!eligible(i)?'<br>🔒 '+['','完成一關','連續學習 7 天','收集 100 詞'][i]:!owned(tab,i)?'<br>🪙 '+prices[tab][i]:''}</button>`).join('')+'</div><p class="note">點選即可預覽。儲存前會確認購買，已購品可重複使用。</p>'
}
function render(keep=false){
 const pos=keep?ui.querySelector('.choices')?.scrollTop:0
 const price=cost(),blocked=(draft.mode&&!guest(draft.pet))||!eligible(draft.title)
 modal.classList.toggle('wide',editing)
 ui.innerHTML=css+'<div class="top">'+(editing?btn('cancel','‹ 取消')+'<b>編輯名片</b>'+btn('save',price?'購買並儲存 🪙 '+price:'✓ 儲存',true,blocked):btn('score','‹ 今日成績')+btn('view',friend?'切回自己':'好友視角',true)+btn('exit','關閉'))+'</div><div class="wrap '+(editing?'edit':'')+'"><div><div class="card">'+art(draft,d.en.wear,friend?null:look)+(editing?'':info())+'</div>'+(editing?'<div class="note">'+btn('name','✎ 修改暱稱',tab==='name')+'　🪙 '+d.en.coins+'</div>':'')+'</div>'+(editing?'<div class="panel">'+panel()+'</div>':'')+'</div>'
 if(!editing)Social.count(ui.querySelector('#socialCount'),friend)
 if(pos&&ui.querySelector('.choices'))ui.querySelector('.choices').scrollTop=pos
}
function apply(){
 const input=ui.querySelector('#nick')
 if(input&&!d.profile.nickLocked){
 const n=input.value.trim().normalize('NFKC')
 if(!valid(n)){alert('請輸入 1～10 個中文字、英文字母或數字，不可使用網址或長串數字。');input.focus();return false}
 draft.nick=n
 }
 return true
}
function commit(){
 if(!apply()||draft.mode&&!guest(draft.pet)||!eligible(draft.title))return
 if(d.profile.nickLocked)draft.nick=current().nick
 if(!draft.mode)draft.pet=0
 const price=cost(),items=Object.keys(prices).filter(k=>!owned(k,draft[k]))
 if(price>d.en.coins)return alert('金幣不足，未扣款。請更換付費項目。')
 if(price&&!confirm(items.map(k=>choices[k][draft[k]]+' '+prices[k][draft[k]]+' 金幣').join('\n')+'\n共 '+price+' 金幣，確認購買並儲存？'))return
 const persisted=read(key)
 if(persisted?.en?.coins!==d.en.coins||JSON.stringify(persisted.card381)!==JSON.stringify(d.card381)||persisted.profile?.nickLocked!==d.profile.nickLocked)return alert('其他頁面的進度有變動，請重新整理後再試。')
 const prev={card381:d.card381,cardGoods:d.cardGoods,cardTitles:d.cardTitles}
 d.card381={...draft}
 d.cardGoods=[...new Set([...(Array.isArray(d.cardGoods)?d.cardGoods:[]),...items.map(k=>k+draft[k])])]
 if(eligible(2))d.cardTitles=[2]
 d.en.coins-=price
 if(!save()){Object.assign(d,prev);d.en.coins+=price;save();return alert('儲存失敗，未扣款。')}
 editing=false;render();modal.scrollTop=0
}
ui.addEventListener('input',e=>{if(e.target.id==='nick')ui.querySelector('#count').textContent=[...e.target.value].length+' / 10'})
ui.addEventListener('click',async e=>{
 const action=e.target.closest('button')?.dataset.a
 if(!action)return
 const [a,v]=action.split(':')
 switch(a){
 case 'exit':return modal.close()
 case 'score':modal.close();return Rewards.progress()
 case 'view':friend=!friend;qr=false;break
 case 'qr':qr=!qr;break
 case 'friends':modal.close();Social.open();return
 case 'share':return Social.share()
 case 'copy':try{await navigator.clipboard.writeText(code());e.target.textContent='已複製'}catch{prompt('複製好友代碼',code())}return
 case 'edit':case 'name':if(tab==='name'&&editing)return;editing=true;tab=a==='edit'?'mode':'name';break
 case 'cancel':draft=current();editing=false;tab='mode';break
 case 'tab':if(!apply())return;tab=v;break
 case 'pick':draft[tab]=+v;if(tab==='mode'&&!guest(draft.pet))draft.pet=0;break
 case 'pet':draft.pet=+v;break
 case 'random':{const input=ui.querySelector('#nick'),opts=nicknames.filter(n=>n!==input.value);input.value=opts[Math.floor(Math.random()*opts.length)];input.dispatchEvent(new Event('input',{bubbles:true}));return}
 case 'apply':if(!apply())return;tab='mode';break
 case 'save':return commit()
 }
 render(a==='pet')
 if(['edit','cancel','view'].includes(a))modal.scrollTop=0
 if(a==='name'){const input=ui.querySelector('#nick');input.scrollIntoView({block:'center'});input.focus();input.select()}
 if(a==='qr'&&qr)modal.scrollTop=modal.scrollHeight
})
function open(){
 get('daily').close()
 draft=current();editing=friend=qr=false;tab='mode'
 days=Date.parse(day())-Date.parse(d.studyCycle?.date)<=86400000?d.studyCycle.days||0:0
 rounds=new Set(d.school?.done||[]).size+new Set(d.en.wins).size
 if(!eligible(draft.title))draft.title=0
 look=read('miya.roomLook330')?.frames?.[0]
 if(typeof look!=='string'||!/^data:image\/(webp|png);base64,[a-zA-Z0-9+/=]+$/.test(look))look=''
 render();modal.showModal();modal.scrollTop=0
}
function lock(b){
 d.profile.nickLocked=!d.profile.nickLocked
 if(!save()){d.profile.nickLocked=!d.profile.nickLocked;return alert('設定未儲存')}
 b.textContent=d.profile.nickLocked?'🔒 暱稱已鎖定 · 點選解鎖':'🔓 允許改名 · 點選鎖定'
}
refresh()
function publicCard(el,p,detail=false){
 const v={nick:valid(p.nick)?p.nick:'MIYA',pet:Math.max(0,Math.min(6+Family.cousins.length,Number(p.pet)||0))}
 if(!Number.isInteger(v.pet))v.pet=0
 for(const k of groups)v[k]=Number.isInteger(+p[k])&&choices[k][+p[k]]?+p[k]:0
 let xp=Number(p.xp)||0,l=1
 while(l<40){const cost=l>=30?21:3*(1+Math.floor(l/5));if(xp<cost)break;xp-=cost;l++}
 if(l===40)l+=Math.floor(xp/24)
 const shadow=el.attachShadow({mode:'open'})
 shadow.innerHTML=css+'<style>.name{pointer-events:none}.row{font-size:14px;padding:9px;margin:8px 0 0}.row span:last-child{'+(p.xp==null?'display:none':'')+'}</style>'+art(v,Number(p.wear)||0,null,l)
 shadow.querySelector('.name').tabIndex=-1
 if(p.stats){const bar=document.createElement('div');bar.className='note';bar.textContent=['🔥 '+Number(p.stats[0])+' 天','⭐ '+Number(p.stats[1])+' 關','📚 '+Number(p.stats[2]),'👗 '+Number(p.stats[3])].join('　');shadow.append(bar)}
}
return {open,refresh,lock,publicCard}
})()
})();
