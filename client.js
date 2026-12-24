/**
 * Browser half of the built-in browser bundle.
 *
 * Registers a right-sidebar tab type whose body shows the live view of the
 * Session's shared headless Chromium page: either an arbitrary http(s) URL or
 * a workspace HTML file served by the Host preview route. The panel polls the
 * `/builtin-browser` Connection RPC for the current page state and screencast
 * frames, and forwards mouse, wheel and keyboard input to the same page the
 * agent controls. Local pages reload when workspace source files change.
 */
window.__ModuleLoader__.load({
  id: '@dsh-local/view-e7d591d1-05d7-40bf-84b4-7b0fa3db4200',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useCallback, useEffect, useRef, useState } = React

    const PACKAGE_NAME = '@dsh-local/view-e7d591d1-05d7-40bf-84b4-7b0fa3db4200'
    const NS = 'builtinBrowser'
    const KIND = `${PACKAGE_NAME}/browser`
    const CHANNEL = '/builtin-browser'
    const STORAGE_PREFIX = 'dsh.builtin-browser.v1.'
    const POLL_MS = 900
    const FRAME_POLL_MS = 250

    const zh = {
      'type.label': '内置浏览器',
      'guide.title': '内置浏览器',
      'guide.description': '在右侧打开网页或工作区 HTML 预览，并可实时操作',
      'address.placeholder': '输入网址，如 https://example.com',
      'go': '打开',
      'refresh': '刷新',
      'back': '后退',
      'forward': '前进',
      'close': '结束',
      'file.select': '工作区 HTML 文件',
      'file.placeholder': '选择 HTML 文件…',
      'file.loading': '加载文件列表…',
      'file.none': '工作区未找到 HTML 文件',
      'empty': '在地址栏输入网址，或从工作区选择 HTML 文件进行预览。',
      'frame.title': '内置浏览器页面',
      'loading': '加载中…',
      'live.hint': '点击画面操作 · 滚轮滚动 · 可直接输入或粘贴',
      'popout.live': '弹出实时画面',
      'popout.title': '内置浏览器 · 实时画面',
      'popout.disabled': '先打开一个页面才能弹出实时画面',
      'popout.hint': '点击画面操作 · 滚轮滚动 · 可直接输入或粘贴 · 此标签页只是实时投屏',
      'popout.liveStatus': '实时同步中',
      'popout.waiting': '等待画面…',
      'popout.disconnected': '连接断开，请保持 DSH 页面打开',
      'popout.closed': '页面已关闭，请回到 DSH 重新打开',
      'newtab.open': '新标签页打开',
      'newtab.disabled': '先打开一个页面才能在新标签页中打开地址',
      'newtab.title': '在新标签页打开当前页面地址（独立实例，不与内置浏览器同步）',
      'newtab.failed': '当前页面没有可打开的 http(s) 地址',
      'popup.blocked': '浏览器阻止了弹出窗口，请允许弹窗后重试',
      'popup.failed': '无法创建实时画面标签页',
      'error.empty': '请输入网址。',
      'error.invalidUrl': '请输入有效的 http:// 或 https:// 网址。',
      'error.host': '无法连接页面状态服务。',
      'error.openFailed': '无法打开此页面。',
    }
    const en = {
      'type.label': 'Built-in browser',
      'guide.title': 'Built-in browser',
      'guide.description': 'Open a web page or workspace HTML preview in the right sidebar and interact with it live',
      'address.placeholder': 'Enter a URL, e.g. https://example.com',
      'go': 'Go',
      'refresh': 'Refresh',
      'back': 'Back',
      'forward': 'Forward',
      'close': 'End',
      'file.select': 'Workspace HTML file',
      'file.placeholder': 'Choose HTML file…',
      'file.loading': 'Loading files…',
      'file.none': 'No HTML files in this workspace',
      'empty': 'Enter a URL in the address bar or choose an HTML file from the workspace to preview it.',
      'frame.title': 'Built-in browser page',
      'loading': 'Loading…',
      'live.hint': 'Click the page to interact · scroll with the wheel · type or paste',
      'popout.live': 'Pop out live view',
      'popout.title': 'Built-in browser · Live view',
      'popout.disabled': 'Open a page before popping out the live view',
      'popout.hint': 'Click the page to interact · scroll with the wheel · type or paste · This tab is a live mirror',
      'popout.liveStatus': 'Live',
      'popout.waiting': 'Waiting for the live view…',
      'popout.disconnected': 'Connection lost; keep the DSH page open',
      'popout.closed': 'The page is closed; reopen it from DSH',
      'newtab.open': 'Open in new tab',
      'newtab.disabled': 'Open a page before opening its address in a new tab',
      'newtab.title': 'Open the current page address in a new tab (independent, not synced with the built-in browser)',
      'newtab.failed': 'The current page has no openable http(s) address',
      'popup.blocked': 'The browser blocked the popup; allow popups and try again',
      'popup.failed': 'Could not create the live-view tab',
      'error.empty': 'Enter a URL.',
      'error.invalidUrl': 'Enter a valid http:// or https:// URL.',
      'error.host': 'Could not reach the Host page state service.',
      'error.openFailed': 'Could not open this page.',
    }
    const ja = {
      'type.label': '内蔵ブラウザ',
      'guide.title': '内蔵ブラウザ',
      'guide.description': '右側サイドバーで Web ページやワークスペースの HTML を開き、その場で操作する',
      'address.placeholder': 'URL を入力（例: https://example.com）',
      'go': '移動',
      'refresh': '更新',
      'back': '戻る',
      'forward': '進む',
      'close': '終了',
      'file.select': 'ワークスペースの HTML ファイル',
      'file.placeholder': 'HTML ファイルを選択…',
      'file.loading': 'ファイルを読み込み中…',
      'file.none': 'ワークスペースに HTML ファイルがありません',
      'empty': 'アドレスバーに URL を入力するか、ワークスペースから HTML ファイルを選んでプレビューします。',
      'frame.title': '内蔵ブラウザのページ',
      'loading': '読み込み中…',
      'live.hint': 'クリックで操作 · ホイールでスクロール · 入力・貼り付け可',
      'popout.live': 'ライブ表示をポップアウト',
      'popout.title': '内蔵ブラウザ · ライブ表示',
      'popout.disabled': 'ページを開くとライブ表示をポップアウトできます',
      'popout.hint': 'クリックで操作 · ホイールでスクロール · 入力・貼り付け可 · このタブはライブミラーです',
      'popout.liveStatus': 'ライブ同期中',
      'popout.waiting': '表示を待機中…',
      'popout.disconnected': '接続が切れました。DSH ページを開いたままにしてください',
      'popout.closed': 'ページは閉じられました。DSH から再度開いてください',
      'newtab.open': '新しいタブで開く',
      'newtab.disabled': 'ページを開くと新しいタブで URL を開けます',
      'newtab.title': '現在のページの URL を新しいタブで開く（独立・内蔵ブラウザとは同期しません）',
      'newtab.failed': '現在のページに開ける http(s) URL がありません',
      'popup.blocked': 'ポップアップがブロックされました。許可してから再試行してください',
      'popup.failed': 'ライブ表示タブを作成できませんでした',
      'error.empty': 'URL を入力してください。',
      'error.invalidUrl': '有効な http:// または https:// の URL を入力してください。',
      'error.host': 'ホストのページ状態サービスに接続できません。',
      'error.openFailed': 'このページを開けませんでした。',
    }
    const es = {
      'type.label': 'Navegador integrado',
      'guide.title': 'Navegador integrado',
      'guide.description': 'Abre una página web o una vista previa HTML del espacio de trabajo en la barra lateral derecha y actúa en ella en vivo',
      'address.placeholder': 'Introduce una URL, p. ej. https://example.com',
      'go': 'Ir',
      'refresh': 'Actualizar',
      'back': 'Atrás',
      'forward': 'Adelante',
      'close': 'Finalizar',
      'file.select': 'Archivo HTML del espacio de trabajo',
      'file.placeholder': 'Elegir archivo HTML…',
      'file.loading': 'Cargando archivos…',
      'file.none': 'No hay archivos HTML en este espacio de trabajo',
      'empty': 'Introduce una URL en la barra de direcciones o elige un archivo HTML del espacio de trabajo para previsualizarlo.',
      'frame.title': 'Página del navegador integrado',
      'loading': 'Cargando…',
      'live.hint': 'Haz clic para interactuar · rueda para desplazar · escribe o pega',
      'popout.live': 'Mostrar vista en vivo aparte',
      'popout.title': 'Navegador integrado · Vista en vivo',
      'popout.disabled': 'Abre una página para mostrar su vista en vivo',
      'popout.hint': 'Haz clic para interactuar · rueda para desplazar · escribe o pega · Esta pestaña es un espejo en vivo',
      'popout.liveStatus': 'En vivo',
      'popout.waiting': 'Esperando la vista en vivo…',
      'popout.disconnected': 'Se perdió la conexión; mantén la página de DSH abierta',
      'popout.closed': 'La página está cerrada; vuelve a abrirla desde DSH',
      'newtab.open': 'Abrir en pestaña nueva',
      'newtab.disabled': 'Abre una página para abrir su dirección en una pestaña nueva',
      'newtab.title': 'Abre la dirección actual en una pestaña nueva (independiente, sin sincronizar con el navegador integrado)',
      'newtab.failed': 'La página actual no tiene una dirección http(s) que abrir',
      'popup.blocked': 'El navegador bloqueó la ventana; permite las ventanas emergentes y reintenta',
      'popup.failed': 'No se pudo crear la pestaña de vista en vivo',
      'error.empty': 'Introduce una URL.',
      'error.invalidUrl': 'Introduce una URL válida http:// o https://.',
      'error.host': 'No se pudo conectar con el servicio de estado de página del Host.',
      'error.openFailed': 'No se pudo abrir esta página.',
    }
    const fr = {
      'type.label': 'Navigateur intégré',
      'guide.title': 'Navigateur intégré',
      'guide.description': 'Ouvre une page web ou un aperçu HTML de l\'espace de travail dans la barre latérale droite et permet d\'agir en direct',
      'address.placeholder': 'Saisissez une URL, p. ex. https://example.com',
      'go': 'Aller',
      'refresh': 'Actualiser',
      'back': 'Précédent',
      'forward': 'Suivant',
      'close': 'Terminer',
      'file.select': 'Fichier HTML de l\'espace de travail',
      'file.placeholder': 'Choisir un fichier HTML…',
      'file.loading': 'Chargement des fichiers…',
      'file.none': 'Aucun fichier HTML dans cet espace de travail',
      'empty': 'Saisissez une URL dans la barre d\'adresse ou choisissez un fichier HTML de l\'espace de travail à prévisualiser.',
      'frame.title': 'Page du navigateur intégré',
      'loading': 'Chargement…',
      'live.hint': 'Cliquez pour interagir · molette pour défiler · saisissez ou collez',
      'popout.live': 'Afficher la vue en direct à part',
      'popout.title': 'Navigateur intégré · Vue en direct',
      'popout.disabled': 'Ouvrez une page pour afficher sa vue en direct',
      'popout.hint': 'Cliquez pour agir · molette pour défiler · saisissez ou collez · Cet onglet est un miroir en direct',
      'popout.liveStatus': 'En direct',
      'popout.waiting': 'En attente de la vue en direct…',
      'popout.disconnected': 'Connexion perdue ; gardez la page DSH ouverte',
      'popout.closed': 'La page est fermée ; rouvrez-la depuis DSH',
      'newtab.open': 'Ouvrir dans un nouvel onglet',
      'newtab.disabled': 'Ouvrez une page pour ouvrir son adresse dans un nouvel onglet',
      'newtab.title': 'Ouvrir l’adresse actuelle dans un nouvel onglet (indépendant, non synchronisé avec le navigateur intégré)',
      'newtab.failed': 'La page actuelle n’a pas d’adresse http(s) à ouvrir',
      'popup.blocked': 'La fenêtre a été bloquée ; autorisez les pop-ups et réessayez',
      'popup.failed': 'Impossible de créer l’onglet de vue en direct',
      'error.empty': 'Saisissez une URL.',
      'error.invalidUrl': 'Saisissez une URL http:// ou https:// valide.',
      'error.host': 'Impossible de joindre le service d\'état de page du Host.',
      'error.openFailed': 'Impossible d\'ouvrir cette page.',
    }
    const de = {
      'type.label': 'Integrierter Browser',
      'guide.title': 'Integrierter Browser',
      'guide.description': 'Öffnet eine Webseite oder HTML-Vorschau des Arbeitsbereichs in der rechten Seitenleiste und erlaubt direkte Bedienung',
      'address.placeholder': 'URL eingeben, z. B. https://example.com',
      'go': 'Öffnen',
      'refresh': 'Aktualisieren',
      'back': 'Zurück',
      'forward': 'Vorwärts',
      'close': 'Beenden',
      'file.select': 'HTML-Datei im Arbeitsbereich',
      'file.placeholder': 'HTML-Datei wählen…',
      'file.loading': 'Dateien werden geladen…',
      'file.none': 'Keine HTML-Dateien im Arbeitsbereich',
      'empty': 'Gib eine URL in die Adressleiste ein oder wähle eine HTML-Datei aus dem Arbeitsbereich zur Vorschau.',
      'frame.title': 'Seite des integrierten Browsers',
      'loading': 'Lädt…',
      'live.hint': 'Klicken zum Bedienen · Rad zum Scrollen · tippen oder einfügen',
      'popout.live': 'Live-Ansicht herauslösen',
      'popout.title': 'Integrierter Browser · Live-Ansicht',
      'popout.disabled': 'Öffne eine Seite, um die Live-Ansicht herauszulösen',
      'popout.hint': 'Klicken zum Bedienen · Rad zum Scrollen · tippen oder einfügen · Dieser Tab ist eine Live-Spiegelung',
      'popout.liveStatus': 'Live',
      'popout.waiting': 'Warte auf die Live-Ansicht…',
      'popout.disconnected': 'Verbindung getrennt; halte die DSH-Seite geöffnet',
      'popout.closed': 'Die Seite ist geschlossen; öffne sie erneut über DSH',
      'newtab.open': 'In neuem Tab öffnen',
      'newtab.disabled': 'Öffne eine Seite, um ihre Adresse in einem neuen Tab zu öffnen',
      'newtab.title': 'Die aktuelle Seitenadresse in einem neuen Tab öffnen (unabhängig, nicht mit dem integrierten Browser synchronisiert)',
      'newtab.failed': 'Die aktuelle Seite hat keine öffnungsfähige http(s)-Adresse',
      'popup.blocked': 'Das Pop-up wurde blockiert; erlaube Pop-ups und versuche es erneut',
      'popup.failed': 'Der Live-Ansicht-Tab konnte nicht erstellt werden',
      'error.empty': 'Gib eine URL ein.',
      'error.invalidUrl': 'Gib eine gültige http://- oder https://-URL ein.',
      'error.host': 'Der Seitenstatus-Dienst des Hosts ist nicht erreichbar.',
      'error.openFailed': 'Diese Seite konnte nicht geöffnet werden.',
    }
    const ru = {
      'type.label': 'Встроенный браузер',
      'guide.title': 'Встроенный браузер',
      'guide.description': 'Открывает веб-страницу или HTML-предпросмотр рабочей области в правой боковой панели и позволяет управлять ею',
      'address.placeholder': 'Введите URL, напр. https://example.com',
      'go': 'Перейти',
      'refresh': 'Обновить',
      'back': 'Назад',
      'forward': 'Вперёд',
      'close': 'Завершить',
      'file.select': 'HTML-файл рабочей области',
      'file.placeholder': 'Выбрать HTML-файл…',
      'file.loading': 'Загрузка файлов…',
      'file.none': 'В рабочей области нет HTML-файлов',
      'empty': 'Введите URL в адресной строке или выберите HTML-файл из рабочей области для предпросмотра.',
      'frame.title': 'Страница встроенного браузера',
      'loading': 'Загрузка…',
      'live.hint': 'Клик — действие · колесо — прокрутка · ввод или вставка',
      'popout.live': 'Открыть живую трансляцию',
      'popout.title': 'Встроенный браузер · Живая трансляция',
      'popout.disabled': 'Откройте страницу, чтобы открыть живую трансляцию',
      'popout.hint': 'Клик — действие · колесо — прокрутка · ввод или вставка · Эта вкладка — живое зеркало',
      'popout.liveStatus': 'В эфире',
      'popout.waiting': 'Ожидание живого изображения…',
      'popout.disconnected': 'Связь потеряна; держите страницу DSH открытой',
      'popout.closed': 'Страница закрыта; откройте её снова в DSH',
      'newtab.open': 'Открыть в новой вкладке',
      'newtab.disabled': 'Откройте страницу, чтобы открыть её адрес в новой вкладке',
      'newtab.title': 'Открыть адрес текущей страницы в новой вкладке (независимо, без синхронизации со встроенным браузером)',
      'newtab.failed': 'У текущей страницы нет открываемого http(s)-адреса',
      'popup.blocked': 'Браузер заблокировал всплывающее окно; разрешите всплывающие окна и повторите',
      'popup.failed': 'Не удалось создать вкладку живой трансляции',
      'error.empty': 'Введите URL.',
      'error.invalidUrl': 'Введите корректный URL http:// или https://.',
      'error.host': 'Не удалось связаться со службой состояния страницы на хосте.',
      'error.openFailed': 'Не удалось открыть эту страницу.',
    }
    const pt = {
      'type.label': 'Navegador integrado',
      'guide.title': 'Navegador integrado',
      'guide.description': 'Abre uma página web ou uma visualização HTML do espaço de trabalho na barra lateral direita e permite interagir ao vivo',
      'address.placeholder': 'Digite uma URL, ex. https://example.com',
      'go': 'Ir',
      'refresh': 'Atualizar',
      'back': 'Voltar',
      'forward': 'Avançar',
      'close': 'Encerrar',
      'file.select': 'Arquivo HTML do espaço de trabalho',
      'file.placeholder': 'Escolher arquivo HTML…',
      'file.loading': 'Carregando arquivos…',
      'file.none': 'Nenhum arquivo HTML neste espaço de trabalho',
      'empty': 'Digite uma URL na barra de endereço ou escolha um arquivo HTML do espaço de trabalho para visualizar.',
      'frame.title': 'Página do navegador integrado',
      'loading': 'Carregando…',
      'live.hint': 'Clique para interagir · roda para rolar · digite ou cole',
      'popout.live': 'Destacar visualização ao vivo',
      'popout.title': 'Navegador integrado · Visualização ao vivo',
      'popout.disabled': 'Abra uma página para destacar a visualização ao vivo',
      'popout.hint': 'Clique para interagir · roda para rolar · digite ou cole · Esta aba é um espelho ao vivo',
      'popout.liveStatus': 'Ao vivo',
      'popout.waiting': 'Aguardando a visualização ao vivo…',
      'popout.disconnected': 'Conexão perdida; mantenha a página do DSH aberta',
      'popout.closed': 'A página foi fechada; reabra-a pelo DSH',
      'newtab.open': 'Abrir em nova aba',
      'newtab.disabled': 'Abra uma página para abrir o endereço em uma nova aba',
      'newtab.title': 'Abrir o endereço atual em uma nova aba (independente, sem sincronizar com o navegador integrado)',
      'newtab.failed': 'A página atual não tem um endereço http(s) para abrir',
      'popup.blocked': 'O navegador bloqueou a janela; permita pop-ups e tente novamente',
      'popup.failed': 'Não foi possível criar a aba de visualização ao vivo',
      'error.empty': 'Digite uma URL.',
      'error.invalidUrl': 'Digite uma URL http:// ou https:// válida.',
      'error.host': 'Não foi possível acessar o serviço de estado de página do Host.',
      'error.openFailed': 'Não foi possível abrir esta página.',
    }
    const dictionaries = { zh, en, ja, es, fr, de, ru, pt }

    function normalizeUrl(raw) {
      let text = String(raw == null ? '' : raw).trim()
      if (text.length === 0) return null
      const explicitScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(text) || /^(?:https?|file|data|javascript|blob):/i.test(text)
      if (!explicitScheme) {
        const local = /^(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\]|::1)(:|\/|$)/i.test(text)
        text = `${local ? 'http' : 'https'}://${text}`
      }
      let parsed
      try {
        parsed = new URL(text)
      } catch {
        return null
      }
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null
      if (parsed.hostname.length === 0) return null
      return parsed.href
    }

    function targetKey(target) {
      if (!target) return ''
      return target.mode === 'url' ? `url:${target.url}` : `file:${target.filePath}:${target.previewToken || ''}`
    }

    function escapeHtml(text) {
      return String(text == null ? '' : text).replace(/[&<>"']/g, (ch) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
      }[ch]))
    }

    /** Standalone viewer document for the popped-out live view (no DSH modules). */
    function buildPopoutHtml(labels) {
      const text = JSON.stringify(labels).split('<').join('\\u003c')
      return `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(labels.title)}</title>
<style>
  html, body { height: 100%; }
  body { margin: 0; display: flex; flex-direction: column; overflow: hidden; background: var(--dsw-alias-bg-base, #111317); color: var(--dsw-alias-label-primary, #e6e6e6); font-family: system-ui, -apple-system, "Segoe UI", sans-serif; font-size: 13px; }
  .bb-bar { display: flex; align-items: center; gap: 10px; padding: 8px 12px; border-bottom: 1px solid var(--dsw-alias-border-l2, #333); }
  #bb-target { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--dsw-alias-label-secondary, #aaa); }
  #bb-status { flex: 0 0 auto; font-weight: 600; white-space: nowrap; }
  #bb-stage { position: relative; flex: 1 1 auto; min-height: 0; display: flex; align-items: center; justify-content: center; overflow: hidden; background: var(--dsw-alias-bg-base, #111317); }
  #bb-frame { display: block; max-width: 100%; max-height: 100%; width: auto; height: auto; object-fit: contain; user-select: none; -webkit-user-drag: none; background: var(--dsw-alias-bg-layer-1, #1a1d21); }
  #bb-frame.dim { opacity: 0.35; }
  [hidden] { display: none !important; }
  #bb-placeholder { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; padding: 24px; text-align: center; color: var(--dsw-alias-label-secondary, #aaa); line-height: 1.5; }
  .bb-hint { padding: 5px 12px; border-top: 1px solid var(--dsw-alias-border-l2, #333); font-size: 11px; line-height: 1.4; color: var(--dsw-alias-label-secondary, #999); }
  #bb-proxy { position: absolute; left: 0; bottom: 0; width: 1px; height: 1px; margin: 0; padding: 0; border: 0; opacity: 0; resize: none; pointer-events: none; }
</style>
</head>
<body>
<div class="bb-bar"><div id="bb-target"></div><div id="bb-status"></div></div>
<div id="bb-stage">
  <img id="bb-frame" alt="" hidden>
  <div id="bb-placeholder"></div>
</div>
<div class="bb-hint" id="bb-hint"></div>
<textarea id="bb-proxy" aria-label="live view input" spellcheck="false" autocomplete="off" autocapitalize="off" autocorrect="off"></textarea>
<script>
(function () {
  var T = ${text}
  var img = document.getElementById('bb-frame')
  var placeholder = document.getElementById('bb-placeholder')
  var statusEl = document.getElementById('bb-status')
  var targetEl = document.getElementById('bb-target')
  var hintEl = document.getElementById('bb-hint')
  var stage = document.getElementById('bb-stage')
  var proxy = document.getElementById('bb-proxy')
  var hasFrame = false
  var width = 1280
  var height = 800
  var lastMessageAt = Date.now()
  document.title = T.title || 'Built-in browser'
  hintEl.textContent = T.hint || ''
  statusEl.textContent = T.waiting || ''
  placeholder.textContent = T.waiting || ''
  try {
    var openerStyle = window.opener && window.opener.getComputedStyle
      ? window.opener.getComputedStyle(window.opener.document.documentElement)
      : null
    if (openerStyle) {
      var names = ['--dsw-alias-bg-base', '--dsw-alias-bg-layer-1', '--dsw-alias-label-primary', '--dsw-alias-label-secondary', '--dsw-alias-border-l2']
      for (var i = 0; i < names.length; i++) {
        var value = openerStyle.getPropertyValue(names[i])
        if (value) document.documentElement.style.setProperty(names[i], value)
      }
    }
  } catch (e) { /* theme variables are optional */ }
  function post(message) {
    try { if (window.opener) window.opener.postMessage(message, '*') } catch (e) { /* opener may be gone */ }
  }
  function showPlaceholder(text) {
    if (hasFrame) return
    placeholder.hidden = false
    placeholder.textContent = text || ''
  }
  function applyFrame(message) {
    if (!message || typeof message.data !== 'string' || message.data.length === 0) return
    img.src = 'data:image/jpeg;base64,' + message.data
    img.hidden = false
    img.className = ''
    hasFrame = true
    placeholder.hidden = true
    width = Number(message.width) || width
    height = Number(message.height) || height
    if (typeof message.target === 'string') targetEl.textContent = message.target
    statusEl.textContent = T.live || ''
  }
  function applyHeartbeat(message) {
    if (typeof message.target === 'string') targetEl.textContent = message.target
    if (message.open) {
      statusEl.textContent = hasFrame ? (T.live || '') : (T.waiting || '')
      if (hasFrame) img.className = ''
      else showPlaceholder(T.waiting)
    } else {
      statusEl.textContent = T.closed || ''
      if (hasFrame) img.className = 'dim'
      else showPlaceholder(T.closed)
    }
  }
  window.addEventListener('message', function (event) {
    if (event.source !== window.opener) return
    var message = event.data
    if (!message || typeof message !== 'object') return
    lastMessageAt = Date.now()
    if (message.type === 'frame') applyFrame(message)
    else if (message.type === 'heartbeat') applyHeartbeat(message)
    else if (message.type === 'disconnected') {
      statusEl.textContent = T.disconnected || ''
      if (hasFrame) img.className = 'dim'
      else showPlaceholder(T.disconnected)
    }
  })
  setInterval(function () {
    if (Date.now() - lastMessageAt > 5000) {
      statusEl.textContent = T.disconnected || ''
      if (hasFrame) img.className = 'dim'
      else showPlaceholder(T.disconnected)
    }
  }, 1000)
  function mapPoint(event) {
    var rect = img.getBoundingClientRect()
    if (!hasFrame || rect.width <= 0 || rect.height <= 0) return null
    var scale = Math.min(rect.width / width, rect.height / height)
    if (!(scale > 0)) return null
    var shownWidth = width * scale
    var shownHeight = height * scale
    var left = rect.left + (rect.width - shownWidth) / 2
    var top = rect.top + (rect.height - shownHeight) / 2
    var x = (event.clientX - left) / scale
    var y = (event.clientY - top) / scale
    if (x < 0 || y < 0 || x > width || y > height) return null
    return { x: x, y: y }
  }
  function focusProxy() {
    try { proxy.focus({ preventScroll: true }) } catch (e) { try { proxy.focus() } catch (e2) { /* ignore */ } }
  }
  img.addEventListener('mousedown', function (event) {
    if (event.button !== 0 && event.button !== 1 && event.button !== 2) return
    event.preventDefault()
    focusProxy()
    var point = mapPoint(event)
    if (point === null) return
    post({ type: 'input', event: {
      type: 'click',
      x: point.x,
      y: point.y,
      button: event.button === 0 ? 'left' : event.button === 1 ? 'middle' : 'right',
      clickCount: event.detail || 1,
    } })
  })
  img.addEventListener('contextmenu', function (event) { event.preventDefault() })
  var wheel = null
  var wheelTimer = null
  stage.addEventListener('wheel', function (event) {
    var point = mapPoint(event)
    if (point === null) return
    event.preventDefault()
    if (wheel === null) {
      wheel = { x: point.x, y: point.y, deltaX: event.deltaX, deltaY: event.deltaY }
    } else {
      wheel.x = point.x
      wheel.y = point.y
      wheel.deltaX += event.deltaX
      wheel.deltaY += event.deltaY
    }
    if (wheelTimer !== null) return
    wheelTimer = setTimeout(function () {
      wheelTimer = null
      var queued = wheel
      wheel = null
      if (queued !== null) post({ type: 'input', event: {
        type: 'wheel', x: queued.x, y: queued.y, deltaX: queued.deltaX, deltaY: queued.deltaY,
      } })
    }, 50)
  }, { passive: false })
  proxy.addEventListener('keydown', function (event) {
    if (event.isComposing || event.key === 'Process') return
    if (['Shift', 'Control', 'Alt', 'Meta', 'AltGraph', 'CapsLock'].indexOf(event.key) >= 0) return
    event.preventDefault()
    post({ type: 'input', event: {
      type: 'key',
      key: event.key,
      code: event.code,
      altKey: event.altKey,
      ctrlKey: event.ctrlKey,
      metaKey: event.metaKey,
      shiftKey: event.shiftKey,
    } })
  })
  proxy.addEventListener('compositionend', function (event) {
    var value = event.data
    if (typeof value === 'string' && value.length > 0) post({ type: 'input', event: { type: 'text', text: value } })
    proxy.value = ''
  })
  proxy.addEventListener('paste', function (event) {
    var value = event.clipboardData ? event.clipboardData.getData('text/plain') : ''
    event.preventDefault()
    if (typeof value === 'string' && value.length > 0) post({ type: 'input', event: { type: 'text', text: value } })
    proxy.value = ''
  })
  window.addEventListener('focus', focusProxy)
  post({ type: 'viewer-ready' })
})()
</script>
</body>
</html>`
    }

    const CSS = `
      .dsh-bb-root { display: flex; flex-direction: column; height: 100%; min-height: 0; background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary); font-size: 13px; }
      .dsh-bb-toolbar { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; padding: 8px; border-bottom: 1px solid var(--dsw-alias-border-l2); }
      .dsh-bb-input { flex: 1 1 150px; min-width: 0; height: 28px; box-sizing: border-box; padding: 0 8px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 8px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font-size: 13px; outline: none; }
      .dsh-bb-input:focus { border-color: var(--dsw-alias-border-selected); }
      .dsh-bb-input::placeholder { color: var(--dsw-alias-label-tertiary); }
      .dsh-bb-select { flex: 0 1 160px; min-width: 96px; max-width: 180px; height: 28px; box-sizing: border-box; padding: 0 6px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 8px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font-size: 12px; outline: none; }
      .dsh-bb-btn { height: 28px; padding: 0 10px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 8px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font-size: 13px; cursor: pointer; white-space: nowrap; }
      .dsh-bb-btn:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); }
      .dsh-bb-btn:disabled { opacity: 0.5; cursor: default; }
      .dsh-bb-error { padding: 6px 10px; font-size: 12px; color: var(--dsw-alias-state-error-primary); border-bottom: 1px solid var(--dsw-alias-border-l2); overflow-wrap: anywhere; }
      .dsh-bb-hint { padding: 4px 10px; font-size: 11px; line-height: 1.4; color: var(--dsw-alias-label-tertiary); border-bottom: 1px solid var(--dsw-alias-border-l2); }
      .dsh-bb-content { position: relative; flex: 1 1 auto; min-height: 0; background: var(--dsw-alias-bg-layer-1); }
      .dsh-bb-stage { position: relative; display: flex; align-items: center; justify-content: center; width: 100%; height: 100%; overflow: hidden; background: var(--dsw-alias-bg-base); outline: none; }
      .dsh-bb-stage:focus-within { box-shadow: inset 0 0 0 1px var(--dsw-alias-border-selected); }
      .dsh-bb-frame { display: block; width: 100%; height: 100%; object-fit: contain; user-select: none; -webkit-user-drag: none; background: var(--dsw-alias-bg-base); }
      .dsh-bb-empty { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; padding: 24px; text-align: center; color: var(--dsw-alias-label-secondary); line-height: 1.5; }
      .dsh-bb-loading { position: absolute; top: 8px; right: 8px; padding: 2px 8px; border-radius: 999px; font-size: 11px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-secondary); border: 1px solid var(--dsw-alias-border-l2); pointer-events: none; }
      .dsh-bb-inputproxy { position: absolute; left: 0; bottom: 0; width: 1px; height: 1px; padding: 0; margin: 0; border: 0; opacity: 0; resize: none; pointer-events: none; }
    `

    function BrowserIcon() {
      return h('svg', {
        width: 16, height: 16, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true,
        style: { flex: '0 0 auto', color: 'currentColor' },
      },
      h('circle', { cx: 8, cy: 8, r: 6.25, stroke: 'currentColor', strokeWidth: 1.2 }),
      h('path', {
        d: 'M1.75 8h12.5M8 1.75c1.8 1.7 2.7 3.8 2.7 6.25S9.8 12.55 8 14.25C6.2 12.55 5.3 10.45 5.3 8S6.2 3.45 8 1.75Z',
        stroke: 'currentColor', strokeWidth: 1.2, strokeLinecap: 'round', strokeLinejoin: 'round',
      }))
    }

    function TabTitle(props) {
      const t = props.t
      return h('span', {
        style: { display: 'inline-flex', alignItems: 'center', gap: '6px', minWidth: 0 },
      },
      h(BrowserIcon),
      h('span', { style: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, t('type.label')))
    }

    function BrowserPanel(props) {
      const { sessionId, useTabInfo } = props
      const requestRef = useRef(props.request)
      requestRef.current = props.request
      const tRef = useRef(props.t)
      tRef.current = props.t
      const reportPanelRef = useRef(props.reportPanel)
      reportPanelRef.current = props.reportPanel

      const [target, setTarget] = useState(null)
      const [draft, setDraft] = useState('')
      const [error, setError] = useState('')
      const [files, setFiles] = useState({ items: [], loaded: false, truncated: false })
      const [frame, setFrame] = useState(null)
      const [loading, setLoading] = useState(false)
      const [canGoBack, setCanGoBack] = useState(false)
      const [canGoForward, setCanGoForward] = useState(false)
      const [currentUrl, setCurrentUrl] = useState('')
      const [pendingTarget, setPendingTarget] = useState(null)
      const targetRef = useRef(null)
      const frameRef = useRef(null)
      const frameSeqRef = useRef(0)
      const addressRef = useRef(null)
      const imgRef = useRef(null)
      const stageRef = useRef(null)
      const inputRef = useRef(null)
      const requestSeqRef = useRef(0)
      const pendingOpenRef = useRef(0)
      const aliveRef = useRef(true)
      const abortRef = useRef(null)
      const filesRequested = useRef(false)
      const visibleRef = useRef(true)
      const historyRef = useRef(null)
      const wheelRef = useRef(null)
      const wheelTimerRef = useRef(null)
      const closedSeqRef = useRef(0)
      const popupRef = useRef(null)
      const pageLabelRef = useRef('')

      const clearLocal = useCallback(() => {
        targetRef.current = null
        frameRef.current = null
        frameSeqRef.current = 0
        setTarget(null)
        setFrame(null)
        setDraft('')
        setError('')
        setLoading(false)
        setCanGoBack(false)
        setCanGoForward(false)
        setCurrentUrl('')
        setPendingTarget(null)
        try { localStorage.removeItem(STORAGE_PREFIX + sessionId) } catch { /* storage unavailable */ }
      }, [sessionId])

      const applyServerState = useCallback((serverState) => {
        if (!serverState || !serverState.mode) return
        closedSeqRef.current = Math.max(closedSeqRef.current, Number(serverState.closedSeq) || 0)
        const next = serverState.mode === 'file'
          ? { mode: 'file', filePath: serverState.filePath, previewToken: serverState.previewToken }
          : { mode: 'url', url: serverState.url }
        const previousKey = targetKey(targetRef.current)
        const nextKey = targetKey(next)
        targetRef.current = next
        setTarget(next)
        if (nextKey !== previousKey) {
          frameRef.current = null
          frameSeqRef.current = 0
          setFrame(null)
        }
        const editingAddress = addressRef.current !== null && document.activeElement === addressRef.current
        if (next.mode === 'url') {
          const shown = typeof serverState.currentUrl === 'string' && serverState.currentUrl.length > 0
            ? serverState.currentUrl
            : next.url
          if (!editingAddress) setDraft(shown)
        } else if (!editingAddress) {
          setDraft('')
        }
        if (nextKey !== previousKey) {
          try { localStorage.setItem(STORAGE_PREFIX + sessionId, JSON.stringify(next)) } catch { /* storage unavailable */ }
        }
        setCanGoBack(serverState.canGoBack === true)
        setCanGoForward(serverState.canGoForward === true)
        setLoading(serverState.loading === true)
        setCurrentUrl(typeof serverState.currentUrl === 'string'
          ? serverState.currentUrl
          : (next.mode === 'url' ? next.url : ''))
      }, [sessionId])

      const openTarget = useCallback(async (next) => {
        const seq = ++requestSeqRef.current
        pendingOpenRef.current += 1
        setPendingTarget(next)
        setError('')
        try {
          const result = await requestRef.current('open', next, abortRef.current ? abortRef.current.signal : undefined)
          if (!aliveRef.current || seq !== requestSeqRef.current) return
          if (!result || !result.ok) {
            setError((result && result.error && result.error.message) || tRef.current('error.openFailed'))
            return
          }
          applyServerState(result.value)
        } catch (_error) {
          if (aliveRef.current && seq === requestSeqRef.current) setError(tRef.current('error.host'))
        } finally {
          pendingOpenRef.current = Math.max(0, pendingOpenRef.current - 1)
          if (seq === requestSeqRef.current) setPendingTarget(null)
        }
      }, [applyServerState])

      const doHistory = useCallback(async (action) => {
        setError('')
        try {
          const result = await requestRef.current('history', { action }, abortRef.current ? abortRef.current.signal : undefined)
          if (!aliveRef.current) return
          if (!result || !result.ok) {
            setError((result && result.error && result.error.message) || tRef.current('error.openFailed'))
            return
          }
          applyServerState(result.value)
        } catch (_error) {
          if (aliveRef.current) setError(tRef.current('error.host'))
        }
      }, [applyServerState])
      historyRef.current = doHistory

      const closePage = useCallback(async () => {
        const seq = ++requestSeqRef.current
        pendingOpenRef.current += 1
        setPendingTarget(null)
        setError('')
        try {
          const result = await requestRef.current('close', {}, abortRef.current ? abortRef.current.signal : undefined)
          if (!aliveRef.current || seq !== requestSeqRef.current) return
          if (!result || !result.ok) {
            setError((result && result.error && result.error.message) || tRef.current('error.openFailed'))
            return
          }
          if (result.value) closedSeqRef.current = Math.max(closedSeqRef.current, Number(result.value.closedSeq) || 0)
          clearLocal()
        } catch (_error) {
          if (aliveRef.current && seq === requestSeqRef.current) setError(tRef.current('error.host'))
        } finally {
          pendingOpenRef.current = Math.max(0, pendingOpenRef.current - 1)
        }
      }, [clearLocal])

      const loadFiles = useCallback(() => {
        if (filesRequested.current) return
        filesRequested.current = true
        setFiles(current => ({ ...current, loading: true }))
        Promise.resolve(requestRef.current('files', {}, abortRef.current ? abortRef.current.signal : undefined))
          .then(result => {
            if (!aliveRef.current) return
            if (result && result.ok && result.value) {
              setFiles({ items: Array.isArray(result.value.files) ? result.value.files : [], loaded: true, truncated: !!result.value.truncated })
            } else {
              filesRequested.current = false
              setFiles({ items: [], loaded: true, truncated: false })
            }
          })
          .catch(() => {
            if (!aliveRef.current) return
            filesRequested.current = false
            setFiles({ items: [], loaded: true, truncated: false })
          })
      }, [])

      const sendInput = useCallback((event) => {
        requestRef.current('input', { event }).catch(() => { /* input is best-effort; the next frame shows the result */ })
      }, [])

      const postPopup = useCallback((message) => {
        const win = popupRef.current
        if (!win) return
        if (win.closed) {
          popupRef.current = null
          return
        }
        try {
          win.postMessage(message, '*')
        } catch (_error) {
          popupRef.current = null
        }
      }, [])

      const mapPoint = (event) => {
        const img = imgRef.current
        const current = frameRef.current
        if (!img || !current || current.width <= 0 || current.height <= 0) return null
        const rect = img.getBoundingClientRect()
        if (rect.width <= 0 || rect.height <= 0) return null
        const scale = Math.min(rect.width / current.width, rect.height / current.height)
        if (!(scale > 0)) return null
        const shownWidth = current.width * scale
        const shownHeight = current.height * scale
        const left = rect.left + (rect.width - shownWidth) / 2
        const top = rect.top + (rect.height - shownHeight) / 2
        const x = (event.clientX - left) / scale
        const y = (event.clientY - top) / scale
        if (x < 0 || y < 0 || x > current.width || y > current.height) return null
        return { x, y }
      }

      useEffect(() => {
        aliveRef.current = true
        const controller = new AbortController()
        abortRef.current = controller
        const signal = controller.signal
        let timer = null

        const initial = async () => {
          try {
            const result = await requestRef.current('state', {}, signal)
            if (!aliveRef.current) return
            if (result && result.ok && result.value && result.value.mode) {
              applyServerState(result.value)
            } else if (result && result.ok && result.value) {
              const closedSeq = Number(result.value.closedSeq) || 0
              closedSeqRef.current = Math.max(closedSeqRef.current, closedSeq)
              let saved = null
              try { saved = JSON.parse(localStorage.getItem(STORAGE_PREFIX + sessionId) || 'null') } catch { saved = null }
              if (closedSeq === 0 && saved && (saved.mode === 'url' || saved.mode === 'file')) {
                await openTarget(saved)
              } else if (saved) {
                clearLocal()
              }
            } else {
              let saved = null
              try { saved = JSON.parse(localStorage.getItem(STORAGE_PREFIX + sessionId) || 'null') } catch { saved = null }
              if (saved && (saved.mode === 'url' || saved.mode === 'file')) {
                await openTarget(saved)
              }
            }
          } catch (_error) {
            if (!aliveRef.current) return
            let saved = null
            try { saved = JSON.parse(localStorage.getItem(STORAGE_PREFIX + sessionId) || 'null') } catch { saved = null }
            if (saved && (saved.mode === 'url' || saved.mode === 'file')) {
              targetRef.current = saved
              setTarget(saved)
              setDraft(saved.mode === 'url' ? saved.url : '')
            }
            setError(tRef.current('error.host'))
          }
        }

        const tick = async () => {
          if (!aliveRef.current) return
          try {
            const result = await requestRef.current('state', {}, signal)
            if (!aliveRef.current) return
            if (result && result.ok && result.value) {
              const serverState = result.value
              if (pendingOpenRef.current === 0) {
                if (serverState.mode) {
                  applyServerState(serverState)
                } else {
                  const closedSeq = Number(serverState.closedSeq) || 0
                  if (closedSeq > closedSeqRef.current) {
                    closedSeqRef.current = closedSeq
                    clearLocal()
                  } else if (targetRef.current) {
                    // The Host lost its page state (for example after a Host reload): re-sync the target this panel still shows.
                    openTarget(targetRef.current)
                  } else {
                    setLoading(false)
                    setCanGoBack(false)
                    setCanGoForward(false)
                  }
                }
              }
            }
          } catch (_error) {
            /* A transient RPC failure keeps the current preview and retries on the next tick. */
          }
          if (aliveRef.current) timer = setTimeout(tick, POLL_MS)
        }

        initial().then(() => { if (aliveRef.current) loadFiles() })
        timer = setTimeout(tick, POLL_MS)
        return () => {
          aliveRef.current = false
          controller.abort()
          if (timer !== null) clearTimeout(timer)
        }
      }, [sessionId, applyServerState, openTarget, loadFiles, clearLocal])

      // Poll the shared browser's latest screencast frame while this panel is visible.
      const targetKeyValue = target ? targetKey(target) : ''
      useEffect(() => {
        if (!targetKeyValue) return undefined
        let stopped = false
        let timer = null
        const controller = new AbortController()
        const tick = async () => {
          if (stopped) return
          const popupOpen = popupRef.current !== null && !popupRef.current.closed
          if (popupRef.current !== null && popupRef.current.closed) popupRef.current = null
          if (visibleRef.current || popupOpen) {
            try {
              const result = await requestRef.current('frame', { since: frameSeqRef.current }, controller.signal)
              if (stopped) return
              if (result && result.ok && result.value) {
                const value = result.value
                if (typeof value.data === 'string' && value.data.length > 0) {
                  const next = {
                    seq: Number(value.seq) || 0,
                    data: value.data,
                    width: Number(value.width) || 1280,
                    height: Number(value.height) || 800,
                  }
                  frameSeqRef.current = next.seq
                  frameRef.current = next
                  setFrame(next)
                  postPopup({
                    type: 'frame',
                    seq: next.seq,
                    data: next.data,
                    width: next.width,
                    height: next.height,
                    target: pageLabelRef.current,
                  })
                }
              }
            } catch (_error) {
              /* The next poll retries; the live page may still be starting. */
            }
          }
          if (!stopped) timer = setTimeout(tick, FRAME_POLL_MS)
        }
        timer = setTimeout(tick, 80)
        return () => {
          stopped = true
          controller.abort()
          if (timer !== null) clearTimeout(timer)
        }
      }, [sessionId, targetKeyValue, postPopup])

      // Pop-out live view channel: frames and state go to the viewer tab, and
      // its pointer/wheel/keyboard input comes back through the same RPC.
      useEffect(() => {
        const onMessage = (event) => {
          const win = popupRef.current
          if (!win || event.source !== win) return
          const data = event.data
          if (!data || typeof data !== 'object') return
          if (data.type === 'viewer-ready') {
            postPopup({ type: 'heartbeat', open: !!targetRef.current, target: pageLabelRef.current })
            const current = frameRef.current
            if (current) {
              postPopup({
                type: 'frame',
                seq: current.seq,
                data: current.data,
                width: current.width,
                height: current.height,
                target: pageLabelRef.current,
              })
            }
            return
          }
          if (data.type === 'input' && data.event && typeof data.event === 'object') {
            const input = data.event
            if (input.type === 'click' || input.type === 'wheel' || input.type === 'key' || input.type === 'text') {
              sendInput(input)
            }
          }
        }
        window.addEventListener('message', onMessage)
        return () => {
          window.removeEventListener('message', onMessage)
          const win = popupRef.current
          if (win && !win.closed) {
            try { win.postMessage({ type: 'disconnected' }, '*') } catch { /* viewer may be gone */ }
          }
          popupRef.current = null
        }
      }, [sendInput, postPopup])

      // Heartbeat keeps the viewer tab aware that the panel and DSH page are
      // still alive; the viewer shows a disconnected state after 5 seconds.
      useEffect(() => {
        const timer = setInterval(() => {
          const win = popupRef.current
          if (!win) return
          if (win.closed) {
            popupRef.current = null
            return
          }
          postPopup({ type: 'heartbeat', open: !!targetRef.current, target: pageLabelRef.current })
        }, 1000)
        return () => clearInterval(timer)
      }, [postPopup])

      useEffect(() => {
        if (!popupRef.current) return
        postPopup({ type: 'heartbeat', open: !!targetRef.current, target: pageLabelRef.current })
      }, [targetKeyValue, postPopup])

      // Forward wheel events with non-passive listener so the page can scroll instead of the panel.
      useEffect(() => {
        const stage = stageRef.current
        if (!stage || !targetKeyValue) return undefined
        const onWheel = (event) => {
          const point = mapPoint(event)
          if (point === null) return
          event.preventDefault()
          const pending = wheelRef.current
          if (pending === null) {
            wheelRef.current = { x: point.x, y: point.y, deltaX: event.deltaX, deltaY: event.deltaY }
          } else {
            pending.x = point.x
            pending.y = point.y
            pending.deltaX += event.deltaX
            pending.deltaY += event.deltaY
          }
          if (wheelTimerRef.current !== null) return
          wheelTimerRef.current = setTimeout(() => {
            wheelTimerRef.current = null
            const queued = wheelRef.current
            wheelRef.current = null
            if (queued !== null) {
              sendInput({ type: 'wheel', x: queued.x, y: queued.y, deltaX: queued.deltaX, deltaY: queued.deltaY })
            }
          }, 50)
          if (typeof wheelTimerRef.current?.unref === 'function') wheelTimerRef.current.unref()
        }
        stage.addEventListener('wheel', onWheel, { passive: false })
        return () => {
          stage.removeEventListener('wheel', onWheel)
          if (wheelTimerRef.current !== null) {
            clearTimeout(wheelTimerRef.current)
            wheelTimerRef.current = null
            wheelRef.current = null
          }
        }
      }, [targetKeyValue, sendInput])

      let tabActions
      let tabVisible = true
      try {
        const tabInfo = useTabInfo()
        tabActions = tabInfo && tabInfo.tab ? tabInfo.tab.actions : undefined
        tabVisible = !(tabInfo && tabInfo.tab && tabInfo.tab.visible === false)
      } catch (_error) {
        tabActions = undefined
      }
      visibleRef.current = tabVisible

      // Report this panel as mounted/open while it is alive, and closed on unmount.
      // The Host treats a missing report after its TTL as not open, so a lost
      // unmount message cannot leave the panel reported open forever.
      useEffect(() => {
        let stopped = false
        const report = (open) => {
          const fn = reportPanelRef.current
          if (typeof fn !== 'function') return
          try {
            const result = fn(open)
            if (result && typeof result.catch === 'function') result.catch(() => { /* best-effort */ })
          } catch (_error) { /* best-effort */ }
        }
        report(true)
        const timer = setInterval(() => { if (!stopped) report(true) }, 15000)
        return () => {
          stopped = true
          clearInterval(timer)
          report(false)
        }
      }, [])

      useEffect(() => {
        if (!tabActions || typeof tabActions.bindCommands !== 'function') return undefined
        return tabActions.bindCommands({ refresh: () => { historyRef.current('reload') } })
      }, [tabActions])

      const t = props.t
      const fileValue = target && target.mode === 'file' ? target.filePath : ''
      const opening = pendingTarget !== null
      const pendingFile = pendingTarget && pendingTarget.mode === 'file' ? pendingTarget.filePath : ''
      const shownFileValue = pendingFile || fileValue
      const items = files.items
      const fileOptions = shownFileValue && !items.includes(shownFileValue) ? [shownFileValue, ...items] : items
      const placeholder = !files.loaded
        ? t(files.loading ? 'file.loading' : 'file.placeholder')
        : items.length === 0 && !shownFileValue
          ? t('file.none')
          : t('file.placeholder')

      const pageLabel = target
        ? (target.mode === 'url' ? (currentUrl || target.url) : target.filePath)
        : ''
      pageLabelRef.current = pageLabel
      const newTabUrl = target
        ? normalizeUrl(currentUrl || (target.mode === 'url' ? target.url : ''))
        : null

      const openPopout = () => {
        if (!targetRef.current) return
        let win = null
        try {
          // Open synchronously inside the click gesture so popup blockers allow it.
          // No window features keeps this a browser tab rather than a popup window.
          win = window.open('', `dsh-bb-viewer-${sessionId}`)
        } catch (_error) {
          win = null
        }
        if (!win) {
          setError(tRef.current('popup.blocked'))
          return
        }
        popupRef.current = win
        try {
          win.document.open()
          win.document.write(buildPopoutHtml({
            title: tRef.current('popout.title'),
            hint: tRef.current('popout.hint'),
            live: tRef.current('popout.liveStatus'),
            waiting: tRef.current('popout.waiting'),
            disconnected: tRef.current('popout.disconnected'),
            closed: tRef.current('popout.closed'),
          }))
          win.document.close()
          try { win.focus() } catch { /* focus may be denied */ }
        } catch (_error) {
          popupRef.current = null
          try { win.close() } catch { /* already gone */ }
          setError(tRef.current('popup.failed'))
          return
        }
        setError('')
        postPopup({ type: 'heartbeat', open: !!targetRef.current, target: pageLabelRef.current })
        const current = frameRef.current
        if (current) {
          postPopup({
            type: 'frame',
            seq: current.seq,
            data: current.data,
            width: current.width,
            height: current.height,
            target: pageLabelRef.current,
          })
        }
      }

      const openPageInNewTab = () => {
        const url = normalizeUrl(currentUrl || (target ? (target.mode === 'url' ? target.url : '') : ''))
        if (url === null) {
          setError(t('newtab.failed'))
          return
        }
        setError('')
        try {
          window.open(url, '_blank', 'noopener,noreferrer')
        } catch (_error) {
          setError(t('newtab.failed'))
        }
      }

      const onSubmit = (event) => {
        event.preventDefault()
        const value = draft.trim()
        if (value.length === 0) {
          setError(t('error.empty'))
          return
        }
        const url = normalizeUrl(value)
        if (url === null) {
          setError(t('error.invalidUrl'))
          return
        }
        openTarget({ mode: 'url', url })
      }

      const onPickFile = (event) => {
        const value = event.currentTarget.value
        if (value.length === 0) return
        openTarget({ mode: 'file', filePath: value })
      }

      const onPageMouseDown = (event) => {
        if (event.button !== 0 && event.button !== 1 && event.button !== 2) return
        event.preventDefault()
        if (inputRef.current !== null) {
          try { inputRef.current.focus({ preventScroll: true }) } catch { inputRef.current.focus() }
        }
        const point = mapPoint(event)
        if (point === null) return
        const button = event.button === 0 ? 'left' : event.button === 1 ? 'middle' : 'right'
        sendInput({
          type: 'click',
          x: point.x,
          y: point.y,
          button,
          clickCount: event.detail || 1,
        })
      }

      const onPageKeyDown = (event) => {
        if (event.isComposing || event.key === 'Process') return
        if (['Shift', 'Control', 'Alt', 'Meta', 'AltGraph', 'CapsLock'].includes(event.key)) return
        event.preventDefault()
        sendInput({
          type: 'key',
          key: event.key,
          code: event.code,
          altKey: event.altKey,
          ctrlKey: event.ctrlKey,
          metaKey: event.metaKey,
          shiftKey: event.shiftKey,
        })
      }

      const onCompositionEnd = (event) => {
        const text = event.data
        if (typeof text === 'string' && text.length > 0) sendInput({ type: 'text', text })
        if (inputRef.current !== null) inputRef.current.value = ''
      }

      const onPaste = (event) => {
        const text = event.clipboardData ? event.clipboardData.getData('text/plain') : ''
        event.preventDefault()
        if (typeof text === 'string' && text.length > 0) sendInput({ type: 'text', text })
        if (inputRef.current !== null) inputRef.current.value = ''
      }

      return h('div', { className: 'dsh-bb-root' },
        h('style', null, CSS),
        h('form', { className: 'dsh-bb-toolbar', onSubmit },
          h('button', {
            type: 'button',
            className: 'dsh-bb-btn',
            disabled: !target || !canGoBack,
            title: t('back'),
            'aria-label': t('back'),
            onClick: () => { historyRef.current('back') },
          }, '←'),
          h('button', {
            type: 'button',
            className: 'dsh-bb-btn',
            disabled: !target || !canGoForward,
            title: t('forward'),
            'aria-label': t('forward'),
            onClick: () => { historyRef.current('forward') },
          }, '→'),
          h('select', {
            className: 'dsh-bb-select',
            'aria-label': t('file.select'),
            title: t('file.select'),
            value: shownFileValue,
            onFocus: loadFiles,
            onMouseDown: loadFiles,
            onChange: onPickFile,
          },
          h('option', { value: '' }, placeholder),
          fileOptions.map(file => h('option', { key: file, value: file }, file))),
          h('input', {
            ref: addressRef,
            className: 'dsh-bb-input',
            type: 'text',
            inputMode: 'url',
            spellCheck: false,
            autoCapitalize: 'off',
            autoCorrect: 'off',
            value: draft,
            placeholder: t('address.placeholder'),
            'aria-label': t('address.placeholder'),
            onChange: (event) => { setDraft(event.currentTarget.value) },
          }),
          h('button', { type: 'submit', className: 'dsh-bb-btn' }, t('go')),
          h('button', {
            type: 'button',
            className: 'dsh-bb-btn',
            disabled: !target,
            title: t('refresh'),
            'aria-label': t('refresh'),
            onClick: () => { historyRef.current('reload') },
          }, t('refresh')),
          h('button', {
            type: 'button',
            className: 'dsh-bb-btn',
            disabled: !target,
            title: target ? t('popout.live') : t('popout.disabled'),
            'aria-label': t('popout.live'),
            onClick: openPopout,
          }, t('popout.live')),
          h('button', {
            type: 'button',
            className: 'dsh-bb-btn',
            disabled: !target,
            title: !target ? t('newtab.disabled') : (newTabUrl ? t('newtab.title') : t('newtab.failed')),
            'aria-label': t('newtab.open'),
            onClick: openPageInNewTab,
          }, t('newtab.open')),
          h('button', {
            type: 'button',
            className: 'dsh-bb-btn',
            disabled: !target,
            title: t('close'),
            'aria-label': t('close'),
            onClick: () => { closePage() },
          }, t('close'))),
        error ? h('div', { className: 'dsh-bb-error', role: 'alert' }, error) : null,
        target ? h('div', { className: 'dsh-bb-hint' }, t('live.hint')) : null,
        h('div', { className: 'dsh-bb-content' },
          target
            ? h('div', { ref: stageRef, className: 'dsh-bb-stage', tabIndex: -1 },
              frame
                ? h('img', {
                  ref: imgRef,
                  className: 'dsh-bb-frame',
                  src: `data:image/jpeg;base64,${frame.data}`,
                  alt: t('frame.title'),
                  draggable: false,
                  onMouseDown: onPageMouseDown,
                  onContextMenu: (event) => { event.preventDefault() },
                })
                : h('div', { className: 'dsh-bb-empty' }, t('loading')),
              h('textarea', {
                ref: inputRef,
                className: 'dsh-bb-inputproxy',
                'aria-label': t('frame.title'),
                spellCheck: false,
                autoCapitalize: 'off',
                autoCorrect: 'off',
                onKeyDown: onPageKeyDown,
                onCompositionEnd,
                onPaste,
              }),
              (loading || opening) && frame ? h('div', { className: 'dsh-bb-loading' }, t('loading')) : null)
            : h('div', { className: 'dsh-bb-empty' }, opening ? t('loading') : t('empty'))))
    }

    return {
      inject: ['slots', 'locale', 'sidebarRight', 'sidebarRightTabs', 'connection'],
      apply(ctx) {
        const t = ctx.locale.bind(NS)
        ctx.effect(() => ctx.locale.register(NS, dictionaries), 'builtin-browser: dictionaries')

        ctx.effect(() => {
          const disposeType = ctx.sidebarRightTabs.register({
            id: PACKAGE_NAME,
            kind: KIND,
            title: () => t('type.label'),
            guide: [{
              id: 'open',
              order: 40,
              icon: BrowserIcon,
              title: () => t('guide.title'),
              description: () => t('guide.description'),
            }],
          })

          const disposeBody = ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({
            name: 'sidebar.right.pane.tab',
            key: PACKAGE_NAME,
            locale: NS,
            inject: (sessionId) => ({
              request: (endpoint, payload, signal) => ctx.connection.rpc.call(
                CHANNEL, endpoint, Object.assign({ panelActive: true }, payload || {}, { sessionId }), signal),
              reportPanel: (open) => ctx.connection.rpc.call(CHANNEL, 'panel', { sessionId, open }),
            }),
          }, BrowserPanel))

          const disposeTitle = ctx.slots.inject('sidebar.right.pane.tab.title', () => ctx.slots.register({
            name: 'sidebar.right.pane.tab.title',
            key: PACKAGE_NAME,
            locale: NS,
          }, TabTitle))

          let stopped = false
          let openTimer = null
          const findTab = (sessionId) => ctx.sidebarRight.openTabs.getSnapshot()
            .find(tab => tab.sessionId === sessionId && tab.kind === KIND)

          const ensureOpen = (sessionId, focus) => {
            let tries = 0
            const step = () => {
              if (stopped) return
              if (ctx.sidebarRight.mounted.getSnapshot() !== sessionId) return
              let tab = findTab(sessionId)
              if (tab === undefined) {
                try { ctx.sidebarRight.openTabIn(sessionId, KIND) } catch { /* store not adopted yet */ }
                tab = findTab(sessionId)
              }
              if (tab !== undefined) {
                if (focus) {
                  try { ctx.sidebarRight.focus(tab.tabId) } catch { /* the session is not on screen */ }
                }
                return
              }
              tries += 1
              if (tries < 80) openTimer = setTimeout(step, 100)
            }
            openTimer = setTimeout(step, 0)
          }

          // Explicit tab removal ends this Session's browser. The sidebar calls
          // this hook only for close/replace, not when switching Sessions.
          let disposeClose = null
          if (typeof ctx.sidebarRight.registerCloseHandler === 'function') {
            try {
              disposeClose = ctx.sidebarRight.registerCloseHandler(KIND, (sessionId) => {
                try {
                  Promise.resolve(ctx.connection.rpc.call(CHANNEL, 'close', { sessionId }))
                    .then((result) => {
                      if (result && result.ok) {
                        try { localStorage.removeItem(STORAGE_PREFIX + sessionId) } catch { /* storage unavailable */ }
                      }
                    })
                    .catch(() => { /* the Host may already be gone */ })
                } catch { /* connection closed */ }
              })
            } catch {
              disposeClose = null
            }
          }

          // Watch the on-screen Session for an agent-initiated open (showSeq) even
          // while the panel tab is closed, then reveal and focus the panel.
          const showSeqSeen = new Map()
          let watchStopped = false
          let watchBusy = false
          const watch = async () => {
            if (watchStopped || watchBusy) return
            const sessionId = ctx.sidebarRight.mounted.getSnapshot()
            if (sessionId === undefined) return
            watchBusy = true
            try {
              const result = await ctx.connection.rpc.call(CHANNEL, 'state', { sessionId })
              if (watchStopped || !result || !result.ok || !result.value) return
              const seq = Number(result.value.showSeq) || 0
              const previous = showSeqSeen.get(sessionId)
              showSeqSeen.set(sessionId, seq)
              if (previous !== undefined && seq > previous && result.value.mode) {
                ensureOpen(sessionId, true)
              }
            } catch (_error) {
              /* retry on the next tick */
            } finally {
              watchBusy = false
            }
          }
          const watchTimer = setInterval(watch, 900)
          watch()

          return () => {
            stopped = true
            watchStopped = true
            clearInterval(watchTimer)
            if (openTimer !== null) clearTimeout(openTimer)
            // Close only this plugin's tab occurrences; unrelated tabs stay usable.
            let snapshot = []
            try { snapshot = ctx.sidebarRight.openTabs.getSnapshot() } catch { snapshot = [] }
            for (const tab of snapshot) {
              if (tab.kind !== KIND) continue
              try { ctx.sidebarRight.closeIn(tab.sessionId, tab.tabId) } catch { /* not adopted in this window */ }
            }
            if (typeof disposeClose === 'function') disposeClose()
            disposeTitle()
            disposeBody()
            disposeType()
          }
        }, 'builtin-browser: right-sidebar browser')
      },
    }
  },
})
