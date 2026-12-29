/*!
 * aurora_qr_handoff.js v20261229_1
 * Circle_Board 獨立水密隔艙：第 61 講 Web Audio 極光 + 第 65 講 QR 跨螢幕接力。
 *
 * 安全邊界：
 *  - 只讀 / 寫本機 localStorage；不呼叫 Supabase，不寫入資料庫。
 *  - 不使用外部 QR 圖片 API；QR 由內建矩陣繪製器產生。
 *  - 不讀取、不解析、不改寫 OAuth token hash；匯入後以 history.replaceState 只移除 ?cb_handoff，
 *    其餘 URL（含原本 hash）原樣保留。
 *  - 任何異常都 catch 並靜默降級；不得中斷原本音訊輸出。
 *
 * QR Code Generator for JavaScript
 * Copyright (c) 2008-2012 Kazuhiko Arase
 * Licensed under MIT license: https://opensource.org/licenses/MIT
 * QR Code is a registered trademark of DENSO WAVE INCORPORATED.
 */
(function () {
  'use strict';

  if (window.__cbAuroraQrHandoff) { return; }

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
          context.fillRect(col * cellSize, row * cellSize, cellSize, cellSize);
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


  var VERSION = '20261229_1';
  var HANDOFF_PARAM = 'cb_handoff';
  var DOCK_ID = 'cbMediaSearchDock';
  var CURATOR_KEY = 'cb_honor_curator';
  var WORKS_KEY = 'cb_handoff_works_v1';
  var MAX_WORKS = 3;
  var STYLE_ID = 'cbAuroraQrHandoffStyle';

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function text(el) { return el ? String(el.textContent || '').trim() : ''; }
  function clamp(s, n) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n); }

  function safeGet(key) {
    try { return window.localStorage.getItem(key); } catch (e) { return null; }
  }
  function safeSet(key, value) {
    try { window.localStorage.setItem(key, value); return true; } catch (e) { return false; }
  }

  function utf8Encode(str) {
    return new TextEncoder().encode(String(str));
  }
  function utf8Decode(bytes) {
    return new TextDecoder().decode(bytes);
  }

  function base64UrlEncode(bytes) {
    var chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
    var out = '';
    var i = 0;
    while (i < bytes.length) {
      var b1 = bytes[i++];
      var b2 = i < bytes.length ? bytes[i++] : undefined;
      var b3 = i < bytes.length ? bytes[i++] : undefined;
      var c1 = b1 >> 2;
      var c2 = ((b1 & 3) << 4) | (b2 === undefined ? 0 : b2 >> 4);
      var c3 = b2 === undefined ? 64 : ((b2 & 15) << 2) | (b3 === undefined ? 0 : b3 >> 6);
      var c4 = b3 === undefined ? 64 : (b3 & 63);
      out += chars[c1] + chars[c2] + (c3 === 64 ? '=' : chars[c3]) + (c4 === 64 ? '=' : chars[c4]);
    }
    return out.replace(/=/g, '');
  }

  function base64UrlDecode(str) {
    var b64 = String(str).replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) { b64 += '='; }
    var bin = atob(b64);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) { bytes[i] = bin.charCodeAt(i); }
    return bytes;
  }

  function gzipBytes(bytes) {
    if (typeof window.CompressionStream !== 'function') { return Promise.resolve(bytes); }
    try {
      var stream = new window.CompressionStream('gzip');
      var writer = stream.writable.getWriter();
      writer.write(bytes);
      writer.close();
      return new window.Response(stream.readable).arrayBuffer().then(function (buf) {
        return new Uint8Array(buf);
      });
    } catch (e) {
      return Promise.resolve(bytes);
    }
  }

  function gunzipBytes(bytes) {
    if (typeof window.DecompressionStream !== 'function') { return Promise.reject(new Error('no DecompressionStream')); }
    try {
      var stream = new window.DecompressionStream('gzip');
      var writer = stream.writable.getWriter();
      writer.write(bytes);
      writer.close();
      return new window.Response(stream.readable).arrayBuffer().then(function (buf) {
        return new Uint8Array(buf);
      });
    } catch (e) {
      return Promise.reject(e);
    }
  }

  function encodeHandoffObject(obj) {
    var raw = utf8Encode(JSON.stringify(obj));
    return gzipBytes(raw).then(function (compressed) {
      return 'v1.' + base64UrlEncode(compressed);
    });
  }

  function decodeHandoffValue(value) {
    if (typeof value !== 'string') { return Promise.resolve(null); }
    var match = /^v1\.(.+)$/.exec(value);
    if (!match) { return Promise.resolve(null); }
    var bytes = null;
    try { bytes = base64UrlDecode(match[1]); } catch (e) { return Promise.resolve(null); }
    return gunzipBytes(bytes).then(function (inflated) {
      return utf8Decode(inflated);
    }).catch(function () {
      return utf8Decode(bytes);
    }).then(function (json) {
      try {
        var obj = JSON.parse(json);
        if (!obj || typeof obj !== 'object') { return null; }
        if (obj.v !== 1 && obj.v !== '1') { return null; }
        if (typeof obj.n !== 'string' && !Array.isArray(obj.w)) { return null; }
        obj.w = Array.isArray(obj.w) ? obj.w.slice(0, MAX_WORKS) : [];
        obj.total = Number(obj.total) || obj.w.length;
        obj.shown = Number(obj.shown) || obj.w.length;
        obj.truncated = obj.truncated === true || obj.total > obj.shown;
        return obj;
      } catch (e) { return null; }
    });
  }

  function readCurator() {
    var raw = safeGet(CURATOR_KEY);
    if (!raw) { return null; }
    try {
      var d = JSON.parse(raw);
      if (!d || typeof d !== 'object') { return null; }
      var name = clamp(d.name, 60);
      if (!name) { return null; }
      return {
        name: name,
        picture: String(d.picture || ''),
        email_verified: d.email_verified === true,
        at: Number(d.at) || 0,
        provider: d.provider === 'google' ? 'google' : 'local',
        avatar: String(d.avatar || '')
      };
    } catch (e) { return null; }
  }

  function quoteKey() {
    var uid = window.currentUser && window.currentUser.id ? String(window.currentUser.id) : 'guest';
    return 'cb_creator_quote_' + uid;
  }

  function readQuote() {
    return clamp(safeGet(quoteKey()) || '', 160);
  }

  function readWorksFromDom() {
    var grid = document.getElementById('addonPortfolioGrid');
    if (!grid) { return []; }
    return $$('.addon-card', grid).map(function (card) {
      var title = card.getAttribute('data-work-title') || text(card.querySelector('h4'));
      var excerpt = card.getAttribute('data-work-excerpt') || text(card.querySelector('p'));
      var link = card.getAttribute('data-work-link') || '';
      var image = card.getAttribute('data-work-image') || '';
      if (!title && !excerpt && !link && !image) { return null; }
      return {
        title: clamp(title || '無題', 120),
        excerpt: clamp(excerpt || '', 220),
        category: clamp(card.getAttribute('data-work-category') || '', 40),
        link: String(link || '').slice(0, 2000),
        image: String(image || '').slice(0, 2000)
      };
    }).filter(Boolean);
  }

  function buildHandoffPayload() {
    var c = readCurator();
    var cards = readWorksFromDom();
    var works = cards.slice(0, MAX_WORKS).map(function (w) {
      return {
        title: clamp(w.title || '無題', 120),
        excerpt: clamp(w.excerpt || '', 220),
        category: clamp(w.category || '', 40),
        link: String(w.link || '').slice(0, 2000),
        image: String(w.image || '').slice(0, 2000)
      };
    });
    return {
      v: 1,
      kind: 'cb_handoff',
      n: c ? c.name : '',
      p: c ? c.picture : '',
      e: c ? c.email_verified : false,
      a: c ? c.avatar : '',
      at: c ? c.at : 0,
      q: readQuote(),
      w: works,
      total: cards.length,
      shown: works.length,
      truncated: cards.length > MAX_WORKS,
      generated: Date.now()
    };
  }

  function removeParam(search, key) {
    var raw = String(search || '').replace(/^\?/, '');
    var parts = raw ? raw.split('&') : [];
    var out = [];
    for (var i = 0; i < parts.length; i++) {
      if (!parts[i]) { continue; }
      var idx = parts[i].indexOf('=');
      var k = idx === -1 ? parts[i] : parts[i].slice(0, idx);
      if (k === key) { continue; }
      out.push(parts[i]);
    }
    return out.length ? ('?' + out.join('&')) : '';
  }

  function buildHandoffUrl(payload) {
    return encodeHandoffObject(payload).then(function (param) {
      var url = new URL(window.location.origin + window.location.pathname + window.location.search);
      url.search = removeParam(url.search, HANDOFF_PARAM);
      url.searchParams.set(HANDOFF_PARAM, param);
      return url.href;
    });
  }

  function clearHandoffParam() {
    try {
      var url = new URL(window.location.href);
      url.search = removeParam(url.search, HANDOFF_PARAM);
      window.history.replaceState(null, '', url.href);
    } catch (e) { /* silent */ }
  }

  function hasHandoffParam() {
    try { return new URLSearchParams(window.location.search).has(HANDOFF_PARAM); }
    catch (e) { return false; }
  }

  function ensureStyles() {
    if (document.getElementById(STYLE_ID)) { return; }
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = ''
      + '#cbAuroraCanvas{display:block;width:100%;height:24px;margin:5px 0 0;border-radius:999px;opacity:.96}'
      + '#cbAuroraSynth{display:inline-flex;align-items:center;gap:5px;margin-top:5px;padding:4px 8px;border-radius:999px;'
      + 'border:1px solid rgba(125,211,252,.28);background:rgba(56,189,248,.12);color:#bae6fd;'
      + 'font:800 10px/1.2 system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;cursor:pointer;'
      + 'touch-action:manipulation;-webkit-tap-highlight-color:transparent}'
      + '#cbAuroraSynth:hover{background:rgba(56,189,248,.2)}'
      + '#cbAuroraSynth[aria-pressed="true"]{background:linear-gradient(135deg,rgba(168,85,247,.55),rgba(236,72,153,.45));color:#fff;border-color:rgba(255,255,255,.35)}'
      + '#cbQuickActions #cbHandoffFab{position:static!important;left:auto!important;bottom:auto!important;width:44px!important;height:44px!important;margin:0;flex:0 0 auto;}'
      + '#cbHandoffFab{position:fixed;left:12px;bottom:calc(82px + env(safe-area-inset-bottom));z-index:2147483002;'
      + 'width:44px;height:44px;border:0;border-radius:50%;display:grid;place-items:center;cursor:pointer;'
      + 'font-size:20px;line-height:1;color:#fff;background:linear-gradient(140deg,#a855f7,#ec4899);'
      + 'box-shadow:0 12px 34px rgba(168,85,247,.42);-webkit-tap-highlight-color:transparent}'
      + '#cbHandoffFab:hover{filter:brightness(1.08)}'
      + '#cbHandoffModal{position:fixed;inset:0;z-index:2147483003;display:grid;place-items:center;padding:16px;'
      + 'background:rgba(3,5,10,.78);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);'
      + 'font-family:system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:#e5e7eb}'
      + '#cbHandoffModal[hidden]{display:none!important}'
      + '#cbHandoffModal .cb-handoff-card{width:min(420px,100%);max-height:calc(100dvh - 32px);overflow:auto;box-sizing:border-box;'
      + 'padding:18px;border-radius:24px;border:1px solid rgba(255,255,255,.16);'
      + 'background:linear-gradient(180deg,#111827,#080b12);box-shadow:0 30px 100px rgba(0,0,0,.72)}'
      + '#cbHandoffModal .cb-handoff-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}'
      + '#cbHandoffModal .cb-handoff-head b{font-size:1rem;line-height:1.35;color:#f8fafc}'
      + '#cbHandoffModal .cb-handoff-close{width:34px;height:34px;flex:0 0 auto;border:1px solid rgba(255,255,255,.18);'
      + 'border-radius:50%;background:rgba(255,255,255,.07);color:#e5e7eb;cursor:pointer;font-size:14px}'
      + '#cbHandoffModal p{font-size:.78rem;line-height:1.6;color:#94a3b8;margin:10px 0 0}'
      + '#cbHandoffModal .cb-handoff-qr-wrap{display:grid;place-items:center;padding:12px;margin-top:12px;'
      + 'border-radius:18px;background:#fff;box-shadow:inset 0 0 0 1px rgba(0,0,0,.08)}'
      + '#cbHandoffModal #cbHandoffQr{display:block;width:100%;max-width:280px;height:auto;image-rendering:pixelated}'
      + '#cbHandoffModal .cb-handoff-info{color:#cbd5e1;font-size:.76rem}'
      + '#cbHandoffModal .cb-handoff-warn{color:#fca5a5}'
      + '#cbHandoffModal .cb-handoff-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}'
      + '#cbHandoffModal .cb-handoff-actions button{border:0;border-radius:999px;padding:11px 15px;'
      + 'font:900 .78rem/1.2 system-ui,sans-serif;cursor:pointer;white-space:nowrap}'
      + '#cbHandoffModal #cbHandoffImport{background:linear-gradient(135deg,#a855f7,#ec4899);color:#fff;box-shadow:0 8px 24px rgba(168,85,247,.35)}'
      + '#cbHandoffModal #cbHandoffCopy{background:rgba(255,255,255,.1);color:#e5e7eb;border:1px solid rgba(255,255,255,.16)}'
      + '#cbHandoffModal #cbHandoffClose2{background:rgba(255,255,255,.08);color:#cbd5e1;border:1px solid rgba(255,255,255,.14)}'
      + '#cbHandoffModal #cbHandoffStatus{min-height:2.8em;color:#a7f3d0}'
      + '#cbHandoffModal #cbHandoffStatus.error{color:#fca5a5}'
      + '@media (max-width:520px){#cbHandoffFab{left:10px;bottom:calc(78px + env(safe-area-inset-bottom))}}'
      + '@media (prefers-reduced-motion: reduce){#cbHandoffFab,#cbHandoffModal *{transition:none!important;animation:none!important}}';
    (document.head || document.documentElement).appendChild(style);
  }

  var aurora = {
    canvas: null,
    ctx: null,
    raf: 0,
    reduced: false,
    interacted: false,
    synthOn: false,
    audio: null,
    ctxAudio: null,
    source: null,
    analyser: null,
    data: null,
    smooth: null,
    mode: 'time',
    synthNodes: null,
    live: true,
    bound: false,
    observer: null,
    resizeObserver: null
  };

  function reducedMotion() {
    try {
      return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (e) { return false; }
  }

  function ensureCanvas() {
    var dock = document.getElementById(DOCK_ID);
    if (!dock) { aurora.canvas = null; return false; }
    var main = dock.querySelector('.cb-ms-main');
    if (!main) { aurora.canvas = null; return false; }
    var canvas = main.querySelector('#cbAuroraCanvas');
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.id = 'cbAuroraCanvas';
      canvas.setAttribute('aria-hidden', 'true');
      var progress = main.querySelector('.cb-ms-dock-progress');
      if (progress) { progress.insertAdjacentElement('afterend', canvas); }
      else { main.appendChild(canvas); }
    }
    var synth = main.querySelector('#cbAuroraSynth');
    if (!synth) {
      synth = document.createElement('button');
      synth.id = 'cbAuroraSynth';
      synth.type = 'button';
      synth.setAttribute('aria-pressed', 'false');
      synth.textContent = '🌌 夜色頻率合成器';
      synth.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        toggleSynth();
      });
      canvas.insertAdjacentElement('afterend', synth);
    }
    aurora.canvas = canvas;
    aurora.ctx = canvas.getContext('2d');
    resizeCanvas();
    if (!aurora.reduced) {
      aurora.reduced = reducedMotion();
    }
    if (!aurora.bound) {
      document.addEventListener('pointerdown', markInteracted, true);
      document.addEventListener('keydown', markInteracted, true);
      document.addEventListener('touchstart', markInteracted, true);
      document.addEventListener('play', onPlayCapture, true);
      document.addEventListener('loadedmetadata', onPlayCapture, true);
      document.addEventListener('visibilitychange', onVisibility, true);
      window.addEventListener('pagehide', onPageHide, true);
      window.addEventListener('pageshow', onPageShow, true);
      window.addEventListener('resize', resizeCanvas, { passive: true });
      if (window.ResizeObserver) {
        aurora.resizeObserver = new ResizeObserver(resizeCanvas);
        aurora.resizeObserver.observe(main);
      }
      aurora.bound = true;
    }
    startLoop();
    return true;
  }

  function resizeCanvas() {
    if (!aurora.canvas || !aurora.ctx) { return; }
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var rect = aurora.canvas.getBoundingClientRect();
    var w = Math.max(1, Math.floor((rect.width || 280) * dpr));
    var h = Math.floor(24 * dpr);
    if (aurora.canvas.width !== w || aurora.canvas.height !== h) {
      aurora.canvas.width = w;
      aurora.canvas.height = h;
    }
    aurora.canvas.style.height = '24px';
    aurora.canvas.style.width = '100%';
  }

  function markInteracted() { aurora.interacted = true; }

  function onPlayCapture(e) {
    if (!e.target || !(e.target instanceof HTMLAudioElement)) { return; }
    ensureCanvas();
    attachAudio(e.target);
  }

  function sameOrigin(src) {
    try {
      var u = new URL(src, window.location.href);
      return u.origin === window.location.origin;
    } catch (e) { return false; }
  }

  function attachAudio(audio) {
    if (!audio || audio === aurora.audio) {
      if (audio) { aurora.audio = audio; }
      return;
    }
    aurora.audio = audio;
    if (!aurora.interacted) { aurora.mode = 'time'; return; }
    var allowed = audio.crossOrigin === 'anonymous' || sameOrigin(audio.currentSrc || audio.src);
    if (!allowed) { aurora.analyser = null; aurora.mode = 'time'; return; }
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) { aurora.analyser = null; aurora.mode = 'time'; return; }
      if (!aurora.ctxAudio) { aurora.ctxAudio = new Ctx(); }
      if (aurora.ctxAudio.state === 'suspended') { aurora.ctxAudio.resume().catch(function () {}); }
      if (!aurora.analyser) {
        var source = aurora.ctxAudio.createMediaElementSource(audio);
        var analyser = aurora.ctxAudio.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.8;
        source.connect(analyser);
        analyser.connect(aurora.ctxAudio.destination);
        aurora.source = source;
        aurora.analyser = analyser;
        aurora.data = new Uint8Array(analyser.frequencyBinCount);
        aurora.mode = 'analyser';
      } else {
        aurora.mode = 'analyser';
      }
    } catch (e) {
      // 跨域 / 無 CORS / 已串入其他 graph：立即降級，絕不中斷音訊。
      aurora.analyser = null;
      aurora.data = null;
      aurora.mode = 'time';
    }
  }

  function ensureSynthAnalyser() {
    if (!aurora.ctxAudio) { return false; }
    if (!aurora.analyser) {
      var analyser = aurora.ctxAudio.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.8;
      analyser.connect(aurora.ctxAudio.destination);
      aurora.analyser = analyser;
      aurora.data = new Uint8Array(analyser.frequencyBinCount);
    }
    return true;
  }

  function toggleSynth() {
    if (aurora.synthOn) { stopSynth(); return; }
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) {
      var btn = document.getElementById('cbAuroraSynth');
      if (btn) { btn.textContent = '🌌 瀏覽器不支援 Web Audio'; }
      return;
    }
    try {
      if (!aurora.ctxAudio) { aurora.ctxAudio = new Ctx(); }
      if (aurora.ctxAudio.state === 'suspended') { aurora.ctxAudio.resume().catch(function () {}); }
      if (!ensureSynthAnalyser()) { return; }
      if (!aurora.synthNodes) {
        var now = aurora.ctxAudio.currentTime;
        var gain = aurora.ctxAudio.createGain();
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.035, now + 1.2);
        var filter = aurora.ctxAudio.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 420;
        var osc1 = aurora.ctxAudio.createOscillator();
        osc1.type = 'sine';
        osc1.frequency.value = 55;
        var osc2 = aurora.ctxAudio.createOscillator();
        osc2.type = 'triangle';
        osc2.frequency.value = 110.5;
        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(gain);
        gain.connect(aurora.analyser);
        osc1.start(now);
        osc2.start(now);
        aurora.synthNodes = { osc1: osc1, osc2: osc2, filter: filter, gain: gain };
      }
      aurora.synthOn = true;
      aurora.mode = 'synth';
      updateSynthButton();
    } catch (e) {
      aurora.synthOn = false;
      aurora.mode = 'time';
      updateSynthButton();
    }
  }

  function stopSynth() {
    if (!aurora.synthNodes) { aurora.synthOn = false; updateSynthButton(); return; }
    try {
      var now = aurora.ctxAudio ? aurora.ctxAudio.currentTime : 0;
      if (aurora.synthNodes.gain && aurora.ctxAudio) {
        aurora.synthNodes.gain.gain.cancelScheduledValues(now);
        aurora.synthNodes.gain.gain.setValueAtTime(aurora.synthNodes.gain.gain.value, now);
        aurora.synthNodes.gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
      }
      var nodes = aurora.synthNodes;
      setTimeout(function () {
        try { nodes.osc1.stop(); } catch (e) {}
        try { nodes.osc2.stop(); } catch (e) {}
        try { nodes.osc1.disconnect(); } catch (e) {}
        try { nodes.osc2.disconnect(); } catch (e) {}
        try { nodes.filter.disconnect(); } catch (e) {}
        try { nodes.gain.disconnect(); } catch (e) {}
      }, 300);
    } catch (e) { /* silent */ }
    aurora.synthNodes = null;
    aurora.synthOn = false;
    aurora.mode = aurora.analyser ? 'analyser' : 'time';
    updateSynthButton();
  }

  function updateSynthButton() {
    var btn = document.getElementById('cbAuroraSynth');
    if (!btn) { return; }
    btn.textContent = aurora.synthOn ? '🌌 夜色頻率合成器：開' : '🌌 夜色頻率合成器';
    btn.setAttribute('aria-pressed', aurora.synthOn ? 'true' : 'false');
  }

  function hasEnergy(data) {
    if (!data) { return false; }
    for (var i = 0; i < data.length; i += 1) { if (data[i] > 3) { return true; } }
    return false;
  }

  function drawAurora(ts) {
    if (!aurora.canvas || !aurora.ctx) { return; }
    var w = aurora.canvas.width;
    var h = aurora.canvas.height;
    if (!w || !h) { return; }
    var ctx = aurora.ctx;
    ctx.clearRect(0, 0, w, h);

    var data = null;
    if (aurora.analyser && aurora.ctxAudio && aurora.ctxAudio.state === 'running') {
      aurora.data = aurora.data || new Uint8Array(aurora.analyser.frequencyBinCount);
      aurora.analyser.getByteFrequencyData(aurora.data);
      if (hasEnergy(aurora.data)) { data = aurora.data; }
    }

    var bars = 28;
    if (!aurora.smooth || aurora.smooth.length !== bars) { aurora.smooth = new Float32Array(bars); }
    var t = aurora.reduced ? 2.4 : ts / 1000;
    var i;
    for (i = 0; i < bars; i++) {
      var target = 0;
      if (data) {
        var idx = Math.min(data.length - 1, Math.floor((i / bars) * data.length * 1.8));
        target = data[idx] / 255;
      } else {
        target = 0.16 + 0.10 * Math.sin(t * 1.7 + i * 0.52) + 0.06 * Math.sin(t * 0.7 - i * 0.21);
      }
      aurora.smooth[i] += (target - aurora.smooth[i]) * 0.2;
    }

    var grad = ctx.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, 'rgba(34,211,238,0.95)');
    grad.addColorStop(0.5, 'rgba(168,85,247,0.95)');
    grad.addColorStop(1, 'rgba(236,72,153,0.9)');

    ctx.beginPath();
    for (i = 0; i < bars; i++) {
      var x = (i / (bars - 1)) * w;
      var y = h * 0.64 - aurora.smooth[i] * h * 0.42;
      if (i === 0) { ctx.moveTo(x, y); } else { ctx.lineTo(x, y); }
    }
    ctx.strokeStyle = grad;
    ctx.lineWidth = Math.max(1, h * 0.035);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.shadowBlur = h * 0.25;
    ctx.shadowColor = 'rgba(34,211,238,0.55)';
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    var fill = ctx.createLinearGradient(0, h * 0.2, 0, h);
    fill.addColorStop(0, 'rgba(34,211,238,0.16)');
    fill.addColorStop(1, 'rgba(168,85,247,0.02)');
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function loop(ts) {
    aurora.raf = 0;
    if (!aurora.live || document.hidden || !aurora.canvas || !aurora.canvas.isConnected) { return; }
    drawAurora(ts);
    if (aurora.reduced) { return; }
    aurora.raf = window.requestAnimationFrame(loop);
  }

  function startLoop() {
    if (aurora.raf) { window.cancelAnimationFrame(aurora.raf); aurora.raf = 0; }
    if (document.hidden || !aurora.canvas) { return; }
    aurora.raf = window.requestAnimationFrame(loop);
  }

  function onVisibility() {
    if (document.hidden) {
      if (aurora.raf) { window.cancelAnimationFrame(aurora.raf); aurora.raf = 0; }
    } else {
      startLoop();
    }
  }

  function onPageHide() {
    aurora.live = false;
    if (aurora.raf) { window.cancelAnimationFrame(aurora.raf); aurora.raf = 0; }
    stopSynth();
  }

  function onPageShow() {
    aurora.live = true;
    ensureCanvas();
    startLoop();
  }

  function ensureFab() {
      var fab = document.getElementById('cbHandoffFab');
      if (!fab) {
        fab = document.createElement('button');
        fab.id = 'cbHandoffFab';
        fab.type = 'button';
        fab.textContent = '📡';
        fab.setAttribute('aria-label', '名片與歌單 QR 接力');
        fab.title = '名片與歌單 QR 接力';
        fab.__cbHandoffBound = false;
      }
      if (!fab.__cbHandoffBound) {
        fab.addEventListener('click', function () {
          var qa = document.getElementById('cbQuickActions');
          if (qa && qa.open) { try { qa.close(); } catch (e) {} }
          if (hasHandoffParam()) { openModal('import'); }
          else { openModal('generate'); }
        });
        fab.__cbHandoffBound = true;
      }
      var slot = document.getElementById('cbQuickQrSlot');
      if (slot) {
        if (fab.parentNode !== slot) slot.appendChild(fab);
      } else if (fab.parentNode !== document.body) {
        document.body.appendChild(fab);
      }
      return fab;
    }

  function ensureModal() {
    var modal = document.getElementById('cbHandoffModal');
    if (modal) { return modal; }
    modal = document.createElement('div');
    modal.id = 'cbHandoffModal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'cbHandoffTitle');
    modal.hidden = true;
    modal.innerHTML = ''
      + '<div class="cb-handoff-card">'
      + '<div class="cb-handoff-head">'
      + '<b id="cbHandoffTitle">📡 名片與歌單接力</b>'
      + '<button id="cbHandoffClose" class="cb-handoff-close" type="button" aria-label="關閉">✕</button>'
      + '</div>'
      + '<p id="cbHandoffSub">用相機掃描，跨螢幕把本機名片帶到另一台裝置。</p>'
      + '<div id="cbHandoffQrWrap" class="cb-handoff-qr-wrap">'
      + '<canvas id="cbHandoffQr" width="512" height="512" aria-label="名片與歌單 QR Code"></canvas>'
      + '</div>'
      + '<p id="cbHandoffInfo" class="cb-handoff-info"></p>'
      + '<div class="cb-handoff-actions">'
      + '<button id="cbHandoffImport" type="button" hidden>一鍵匯入</button>'
      + '<button id="cbHandoffCopy" type="button" hidden>複製網址</button>'
      + '<button id="cbHandoffClose2" type="button">關閉</button>'
      + '</div>'
      + '<p id="cbHandoffStatus" role="status"></p>'
      + '</div>';
    document.body.appendChild(modal);
    modal.addEventListener('click', function (e) {
      if (e.target === modal) { closeModal(); }
    });
    document.getElementById('cbHandoffClose').addEventListener('click', closeModal);
    document.getElementById('cbHandoffClose2').addEventListener('click', closeModal);
    document.getElementById('cbHandoffCopy').addEventListener('click', function () {
      if (!lastHandoffUrl) { return; }
      copyText(lastHandoffUrl).then(function (ok) {
        setStatus(ok ? '✅ 已複製含 QR 的網址' : '❌ 複製失敗，請手動選取網址', !ok);
      });
    });
    document.getElementById('cbHandoffImport').addEventListener('click', function () {
      importHandoff();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !modal.hidden) { closeModal(); }
    });
    return modal;
  }

  var lastHandoffUrl = '';
  var incoming = null;

  function openModal(mode) {
    var modal = ensureModal();
    modal.hidden = false;
    document.body.classList.add('cb-handoff-open');
    if (mode === 'import') {
      showImport();
    } else {
      showGenerate();
    }
  }

  function closeModal() {
    var modal = document.getElementById('cbHandoffModal');
    if (modal) { modal.hidden = true; }
    document.body.classList.remove('cb-handoff-open');
  }

  function setStatus(msg, isError) {
    var el = document.getElementById('cbHandoffStatus');
    if (!el) { return; }
    el.textContent = msg || '';
    el.className = isError ? 'error' : '';
  }

  function setInfo(html) {
    var el = document.getElementById('cbHandoffInfo');
    if (el) { el.innerHTML = html; }
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () {
        return legacyCopy(text);
      });
    }
    return Promise.resolve(legacyCopy(text));
  }

  function legacyCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', 'true');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch (e) { return false; }
  }

  function showGenerate() {
    var modal = document.getElementById('cbHandoffModal');
    if (!modal) { return; }
    var canvas = document.getElementById('cbHandoffQr');
    var wrap = document.getElementById('cbHandoffQrWrap');
    var importBtn = document.getElementById('cbHandoffImport');
    var copyBtn = document.getElementById('cbHandoffCopy');
    if (canvas) { canvas.hidden = false; }
    if (wrap) { wrap.hidden = false; }
    if (importBtn) { importBtn.hidden = true; }
    if (copyBtn) { copyBtn.hidden = false; }
    setStatus('編碼中…');
    var payload = buildHandoffPayload();
    if (!payload.n && !payload.w.length) {
      setInfo('<span class="cb-handoff-warn">目前沒有可分享的本機名片或作品。請先建立個人名片或開啟作品集，再回到這裡產生 QR。</span>');
      setStatus('尚無資料', true);
      return;
    }
    buildHandoffUrl(payload).then(function (url) {
      lastHandoffUrl = url;
      if (canvas) { drawQr(canvas, url); }
      var bits = [];
      bits.push('名片：' + (payload.n || '未設定'));
      bits.push('作品：' + payload.shown + ' 件' + (payload.total > payload.shown ? '（總 ' + payload.total + ' 件，已精選前 ' + payload.shown + ' 項）' : ''));
      if (payload.truncated) { bits.push('⚠️ 超載：僅編碼前 ' + MAX_WORKS + ' 項；請在另一台裝置再精選。'); }
      if (payload.q) { bits.push('金句：' + payload.q); }
      setInfo(bits.join('<br>'));
      setStatus('QR 已就緒；可直接掃描或複製網址。');
    }).catch(function (err) {
      setInfo('<span class="cb-handoff-warn">編碼失敗：' + (err && err.message ? err.message : 'unknown') + '</span>');
      setStatus('無法產生 QR', true);
    });
  }

  function showImport() {
    var modal = document.getElementById('cbHandoffModal');
    if (!modal) { return; }
    var canvas = document.getElementById('cbHandoffQr');
    var wrap = document.getElementById('cbHandoffQrWrap');
    var importBtn = document.getElementById('cbHandoffImport');
    var copyBtn = document.getElementById('cbHandoffCopy');
    if (canvas) { canvas.hidden = true; }
    if (wrap) { wrap.hidden = true; }
    if (importBtn) { importBtn.hidden = false; }
    if (copyBtn) { copyBtn.hidden = true; }
    if (!incoming) {
      setInfo('<span class="cb-handoff-warn">找不到可用的 ?cb_handoff 資料。</span>');
      setStatus('QR 資料無效或已過期', true);
      return;
    }
    var bits = [];
    bits.push('歡迎接力：' + (incoming.n || '未設定名片'));
    bits.push('作品：' + (incoming.w ? incoming.w.length : 0) + ' 件');
    if (incoming.q) { bits.push('金句：' + incoming.q); }
    if (incoming.truncated) { bits.push('⚠️ 來源只精選前 ' + MAX_WORKS + ' 項；完整清單請在來源端確認。'); }
    setInfo(bits.join('<br>'));
    setStatus('點「一鍵匯入」把名片與作品寫到本機 localStorage（不上傳 Supabase）。');
  }

  function importHandoff() {
    if (!incoming) { setStatus('沒有可匯入的資料', true); return; }
    var curator = {
      name: clamp(incoming.n || '', 60),
      picture: String(incoming.p || ''),
      email_verified: incoming.e === true,
      at: Number(incoming.at) || Date.now(),
      provider: 'local',
      avatar: String(incoming.a || '🌐')
    };
    if (!curator.name) {
      setStatus('來源名片空白，無法匯入', true);
      return;
    }
    var works = Array.isArray(incoming.w) ? incoming.w.slice(0, MAX_WORKS) : [];
    var ok = safeSet(CURATOR_KEY, JSON.stringify(curator));
    ok = safeSet(WORKS_KEY, JSON.stringify({
      v: 1,
      savedAt: Date.now(),
      total: Number(incoming.total) || works.length,
      shown: works.length,
      works: works
    })) && ok;
    if (!ok) {
      setStatus('本機儲存不可用（私瀏覽／空間不足）', true);
      return;
    }
    try {
      window.dispatchEvent(new CustomEvent('cb:handoff-imported', {
        detail: { curator: curator, works: works, total: Number(incoming.total) || works.length }
      }));
    } catch (e) { /* silent */ }
    clearHandoffParam();
    setStatus('✅ 已匯入本機名片與作品；Supabase 寫入 = 0。');
    var importBtn = document.getElementById('cbHandoffImport');
    if (importBtn) { importBtn.hidden = true; }
    var copyBtn = document.getElementById('cbHandoffCopy');
    if (copyBtn) { copyBtn.hidden = true; }
  }

  function checkHandoff() {
    var value = null;
    try { value = new URLSearchParams(window.location.search).get(HANDOFF_PARAM); } catch (e) { return; }
    if (!value) { return; }
    decodeHandoffValue(value).then(function (obj) {
      if (!obj) {
        incoming = null;
        openModal('import');
        setStatus('QR 資料無效或已過期', true);
        return;
      }
      incoming = obj;
      openModal('import');
    }).catch(function () {
      incoming = null;
      openModal('import');
      setStatus('QR 資料無效或已過期', true);
    });
  }

  function drawQr(canvas, text) {
    if (!canvas) { return null; }
    var qr;
    try {
      qr = qrcode(0, 'M');
      qr.addData(String(text));
      qr.make();
    } catch (e) {
      return null;
    }
    var count = qr.getModuleCount();
    var margin = 4;
    var size = Math.max(1, Math.floor(canvas.width / (count + margin * 2)));
    var ctx = canvas.getContext('2d');
    if (!ctx) { return null; }
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#000000';
    var r, c;
    for (r = 0; r < count; r++) {
      for (c = 0; c < count; c++) {
        if (qr.isDark(r, c)) {
          ctx.fillRect((c + margin) * size, (r + margin) * size, size, size);
        }
      }
    }
    return qr;
  }

  function ensureObserver() {
    if (aurora.observer) { return; }
    aurora.observer = new MutationObserver(function () {
      if (aurora.observerTimer) { clearTimeout(aurora.observerTimer); }
      aurora.observerTimer = setTimeout(function () {
        aurora.observerTimer = null;
        if (ensureCanvas()) { startLoop(); }
      }, 80);
    });
    aurora.observer.observe(document.body, { childList: true, subtree: true });
  }

  function boot() {
    ensureStyles();
    ensureFab();
    ensureObserver();
    ensureCanvas();
    aurora.reduced = reducedMotion();
    if (window.matchMedia) {
      try {
        var mq = window.matchMedia('(prefers-reduced-motion: reduce)');
        var onChange = function () { aurora.reduced = mq.matches; if (aurora.reduced) { drawAurora(performance.now()); } };
        if (mq.addEventListener) { mq.addEventListener('change', onChange); }
        else if (mq.addListener) { mq.addListener(onChange); }
      } catch (e) { /* silent */ }
    }
    if (hasHandoffParam()) {
      checkHandoff();
    }
    window.__cbAuroraQrHandoff = {
      version: VERSION,
      buildHandoffPayload: buildHandoffPayload,
      buildHandoffUrl: buildHandoffUrl,
      decodeHandoff: decodeHandoffValue,
      drawQr: drawQr,
      open: function () { openModal('generate'); },
      openImport: function () { openModal('import'); },
      importHandoff: importHandoff,
      getState: function () {
        return {
          version: VERSION,
          reducedMotion: aurora.reduced,
          mode: aurora.mode,
          synthOn: aurora.synthOn,
          hasCanvas: !!aurora.canvas,
          raf: !!aurora.raf,
          handoffParam: hasHandoffParam()
        };
      }
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();