/* Pure functions for structural JSON diffing. No DOM, no I/O. */
(function (root) {
  'use strict';

  function typeOf(value) {
    if (value === null) return 'null';
    if (Array.isArray(value)) return 'array';
    return typeof value;
  }

  function isPlainObject(value) {
    return typeOf(value) === 'object';
  }

  function normalizeKey(key, caseInsensitive) {
    return caseInsensitive ? String(key).toLowerCase() : String(key);
  }

  function buildIgnoreSet(keys, caseInsensitive) {
    var set = Object.create(null);
    if (!keys) return set;
    var list = Array.isArray(keys) ? keys : String(keys).split(',');
    for (var i = 0; i < list.length; i++) {
      var k = String(list[i]).trim();
      if (!k) continue;
      set[normalizeKey(k, caseInsensitive)] = true;
    }
    return set;
  }

  function isIgnoredKey(key, ignoreSet, caseInsensitive) {
    if (!ignoreSet) return false;
    return ignoreSet[normalizeKey(key, caseInsensitive)] === true;
  }

  function joinPath(base, key) {
    if (base === '') return String(key);
    return base + '.' + key;
  }

  function joinIndex(base, index) {
    return base + '[' + index + ']';
  }

  function sortPaths(list) {
    return list.slice().sort(function (a, b) {
      return a < b ? -1 : a > b ? 1 : 0;
    });
  }

  /**
   * Structural diff between two JSON values.
   * Returns { added: [path], removed: [path], changed: [{path, from, to}] }.
   * Options: { ignoreKeys: string[]|string, caseInsensitive: boolean }
   */
  function diff(a, b, options) {
    options = options || {};
    var caseInsensitive = !!options.caseInsensitive;
    var ignoreSet = buildIgnoreSet(options.ignoreKeys, caseInsensitive);

    var added = [];
    var removed = [];
    var changed = [];

    function walk(left, right, path) {
      var lt = typeOf(left);
      var rt = typeOf(right);

      if (lt !== rt) {
        changed.push({ path: path, from: lt, to: rt });
        return;
      }

      if (lt === 'object') {
        var leftKeys = Object.keys(left);
        var rightKeys = Object.keys(right);
        var seen = Object.create(null);

        for (var i = 0; i < leftKeys.length; i++) {
          var lk = leftKeys[i];
          seen[normalizeKey(lk, caseInsensitive)] = true;
          if (isIgnoredKey(lk, ignoreSet, caseInsensitive)) continue;
          var childPath = joinPath(path, lk);
          if (!Object.prototype.hasOwnProperty.call(right, lk)) {
            // Try case-insensitive match if requested.
            var matched = null;
            if (caseInsensitive) {
              for (var rk in right) {
                if (Object.prototype.hasOwnProperty.call(right, rk) &&
                    normalizeKey(rk, caseInsensitive) === normalizeKey(lk, caseInsensitive)) {
                  matched = rk;
                  break;
                }
              }
            }
            if (matched === null) {
              removed.push(childPath);
            } else {
              walk(left[lk], right[matched], childPath);
            }
          } else {
            walk(left[lk], right[lk], childPath);
          }
        }

        for (var j = 0; j < rightKeys.length; j++) {
          var rk2 = rightKeys[j];
          if (isIgnoredKey(rk2, ignoreSet, caseInsensitive)) continue;
          if (Object.prototype.hasOwnProperty.call(left, rk2)) continue;
          if (caseInsensitive) {
            var found = false;
            for (var lk2 in left) {
              if (Object.prototype.hasOwnProperty.call(left, lk2) &&
                  normalizeKey(lk2, caseInsensitive) === normalizeKey(rk2, caseInsensitive)) {
                found = true;
                break;
              }
            }
            if (found) continue;
          }
          added.push(joinPath(path, rk2));
        }
        return;
      }

      if (lt === 'array') {
        var max = Math.max(left.length, right.length);
        for (var k = 0; k < max; k++) {
          var idxPath = joinIndex(path, k);
          if (k >= left.length) {
            added.push(idxPath);
          } else if (k >= right.length) {
            removed.push(idxPath);
          } else {
            walk(left[k], right[k], idxPath);
          }
        }
        return;
      }

      // Primitives of the same type: value differences are not reported here
      // (this tool reports structure, not value changes).
    }

    walk(a, b, '');

    return {
      added: sortPaths(added),
      removed: sortPaths(removed),
      changed: changed.slice().sort(function (x, y) {
        return x.path < y.path ? -1 : x.path > y.path ? 1 : 0;
      })
    };
  }

  function parseJson(text) {
    if (typeof text !== 'string') throw new Error('Input must be a string');
    var trimmed = text.trim();
    if (trimmed === '') throw new Error('Empty input');
    return JSON.parse(trimmed);
  }

  function encodeIgnoreList(keys) {
    var list = Array.isArray(keys) ? keys : String(keys || '').split(',');
    var cleaned = [];
    for (var i = 0; i < list.length; i++) {
      var k = String(list[i]).trim();
      if (k) cleaned.push(k);
    }
    return cleaned.join(',');
  }

  function decodeIgnoreList(encoded) {
    if (!encoded) return [];
    var raw = String(encoded);
    try { raw = decodeURIComponent(raw); } catch (e) { /* keep raw */ }
    var parts = raw.split(',');
    var out = [];
    for (var i = 0; i < parts.length; i++) {
      var k = parts[i].trim();
      if (k) out.push(k);
    }
    return out;
  }

  var api = {
    typeOf: typeOf,
    diff: diff,
    parseJson: parseJson,
    encodeIgnoreList: encodeIgnoreList,
    decodeIgnoreList: decodeIgnoreList
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.WebhookPayloadDiffLogic = api;
  }
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
