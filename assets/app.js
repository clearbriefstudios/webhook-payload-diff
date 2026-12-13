/* UI wiring. No arithmetic here; all diffing lives in logic.js. */
(function () {
  'use strict';

  var Logic = window.WebhookPayloadDiffLogic;

  var els = {
    left: document.getElementById('left'),
    right: document.getElementById('right'),
    compare: document.getElementById('compare'),
    sample: document.getElementById('sample'),
    ignoreVolatile: document.getElementById('ignoreVolatile'),
    ignoreCase: document.getElementById('ignoreCase'),
    ignoreKeys: document.getElementById('ignoreKeys'),
    applyIgnore: document.getElementById('applyIgnore'),
    resetIgnore: document.getElementById('resetIgnore'),
    shareStatus: document.getElementById('shareStatus'),
    error: document.getElementById('error'),
    summary: document.getElementById('summary'),
    listAdded: document.getElementById('listAdded'),
    listRemoved: document.getElementById('listRemoved'),
    listChanged: document.getElementById('listChanged'),
    countAdded: document.getElementById('countAdded'),
    countRemoved: document.getElementById('countRemoved'),
    countChanged: document.getElementById('countChanged')
  };

  var VOLATILE_KEYS = ['timestamp', 'time', 'created_at', 'updated_at', 'id', 'request_id', 'event_id', 'nonce', 'signature'];

  var SAMPLE_A = {
    id: 'evt_001',
    type: 'payment.succeeded',
    created_at: '2024-01-01T00:00:00Z',
    data: {
      amount: 1000,
      currency: 'usd',
      customer: { id: 'cus_1', email: 'a@example.com' },
      items: [{ sku: 'A', qty: 1 }]
    }
  };

  var SAMPLE_B = {
    id: 'evt_002',
    type: 'payment.failed',
    created_at: '2024-01-02T00:00:00Z',
    data: {
      amount: '1000',
      currency: 'usd',
      customer: { id: 'cus_2', email: 'a@example.com', phone: '+100' },
      items: [{ sku: 'A', qty: 2 }, { sku: 'B', qty: 1 }]
    }
  };

  function showError(msg) {
    if (!msg) {
      els.error.hidden = true;
      els.error.textContent = '';
      return;
    }
    els.error.hidden = false;
    els.error.textContent = msg;
  }

  function clearList(ul) {
    while (ul.firstChild) ul.removeChild(ul.firstChild);
  }

  function renderList(ul, items, kind) {
    clearList(ul);
    for (var i = 0; i < items.length; i++) {
      var li = document.createElement('li');
      if (kind === 'changed') {
        var item = items[i];
        li.textContent = item.path + '  ';
        var meta = document.createElement('span');
        meta.className = 'meta';
        meta.textContent = '(' + item.from + ' \u2192 ' + item.to + ')';
        li.appendChild(meta);
      } else {
        li.textContent = items[i];
      }
      ul.appendChild(li);
    }
  }

  function currentIgnoreKeys() {
    var raw = els.ignoreKeys.value || '';
    var keys = Logic.decodeIgnoreList(raw);
    if (els.ignoreVolatile.checked) {
      for (var i = 0; i < VOLATILE_KEYS.length; i++) {
        if (keys.indexOf(VOLATILE_KEYS[i]) === -1) keys.push(VOLATILE_KEYS[i]);
      }
    }
    return keys;
  }

  function runCompare() {
    showError('');
    var a, b;
    try {
      a = Logic.parseJson(els.left.value);
    } catch (e) {
      showError('Payload A is not valid JSON: ' + e.message);
      return;
    }
    try {
      b = Logic.parseJson(els.right.value);
    } catch (e) {
      showError('Payload B is not valid JSON: ' + e.message);
      return;
    }

    var result = Logic.diff(a, b, {
      ignoreKeys: currentIgnoreKeys(),
      caseInsensitive: els.ignoreCase.checked
    });

    renderList(els.listAdded, result.added, 'added');
    renderList(els.listRemoved, result.removed, 'removed');
    renderList(els.listChanged, result.changed, 'changed');

    els.countAdded.textContent = String(result.added.length);
    els.countRemoved.textContent = String(result.removed.length);
    els.countChanged.textContent = String(result.changed.length);

    var total = result.added.length + result.removed.length + result.changed.length;
    els.summary.textContent = total === 0
      ? 'No structural differences found.'
      : total + ' structural difference' + (total === 1 ? '' : 's') + ' found.';
  }

  function loadSample() {
    els.left.value = JSON.stringify(SAMPLE_A, null, 2);
    els.right.value = JSON.stringify(SAMPLE_B, null, 2);
    runCompare();
  }

  function writeHash() {
    var keys = Logic.decodeIgnoreList(els.ignoreKeys.value);
    var encoded = Logic.encodeIgnoreList(keys);
    var hash = encoded ? '#ignore=' + encodeURIComponent(encoded) : '';
    if (window.location.hash !== hash) {
      try {
        history.replaceState(null, '', hash || window.location.pathname + window.location.search);
      } catch (e) {
        window.location.hash = hash;
      }
    }
    els.shareStatus.textContent = encoded ? 'Rules saved to URL hash.' : 'No ignore keys set.';
  }

  function readHash() {
    var hash = window.location.hash || '';
    if (hash.indexOf('#ignore=') === 0) {
      var raw = hash.slice('#ignore='.length);
      var keys = Logic.decodeIgnoreList(raw);
      els.ignoreKeys.value = keys.join(', ');
      els.shareStatus.textContent = 'Loaded ' + keys.length + ' ignore key(s) from URL.';
    }
  }

  function applyIgnore() {
    writeHash();
    runCompare();
  }

  function resetIgnore() {
    els.ignoreKeys.value = '';
    els.ignoreVolatile.checked = true;
    els.ignoreCase.checked = false;
    writeHash();
    runCompare();
  }

  els.compare.addEventListener('click', runCompare);
  els.sample.addEventListener('click', loadSample);
  els.applyIgnore.addEventListener('click', applyIgnore);
  els.resetIgnore.addEventListener('click', resetIgnore);
  els.ignoreVolatile.addEventListener('change', runCompare);
  els.ignoreCase.addEventListener('change', runCompare);

  window.addEventListener('hashchange', function () {
    readHash();
    runCompare();
  });

  readHash();
  if (!els.left.value && !els.right.value) {
    loadSample();
  } else {
    runCompare();
  }
})();
