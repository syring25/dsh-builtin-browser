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
    const TOOLBAR_KEY = 'dsh.builtin-browser.toolbarExpanded'
    const POLL_MS = 900
    const DEFAULT_FPS = 4
    const MANAGER_ID = 'builtin-browser-manager'
    const MANAGER_POLL_MS = 2000

    function frameRate(value) {
      return Number.isInteger(value) && value >= 1 && value <= 30 ? value : DEFAULT_FPS
    }

    /** Translate DOM mouse events into the CDP-facing drag payload. */
    function mouseButtonName(button) {
      return button === 1 ? 'middle' : button === 2 ? 'right' : 'left'
    }
    function mouseButtonMask(button) {
      return button === 'left' ? 1 : button === 'right' ? 2 : 4
    }
    function mouseModifiers(event) {
      return (event.altKey ? 1 : 0) | (event.ctrlKey ? 2 : 0) | (event.metaKey ? 4 : 0) | (event.shiftKey ? 8 : 0)
    }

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
      'toolbar.more': '更多',
      'toolbar.less': '收起',
      'file.select': '在侧栏打开 HTML',
      'file.newTab': '在新标签页打开 HTML',
      'file.placeholder': '选择 HTML 文件…',
      'file.loading': '加载文件列表…',
      'file.none': '工作区未找到 HTML 文件',
      'empty': '输入网址，或展开“更多”选择工作区 HTML 文件。',
      'frame.title': '内置浏览器页面',
      'loading': '加载中…',
      'health.launching': '正在启动浏览器…', 'health.navigating': '正在加载网页…',
      'health.waiting-frame': '网页已加载，正在获取画面…',
      'health.recovering': '正在恢复画面…',
      'health.stalled': '暂时无法获取画面',
      'health.background-target': '当前控制的标签页位于后台',
      'health.disconnected': '浏览器连接已断开',
      'health.recover': '恢复画面',
      'health.reload': '重新加载网页',
      'tabs.label': '标签页',
      'tabs.switch': '切换标签页',
      'tabs.close': '关闭标签页',
      'live.hint': '点击画面操作 · 按住拖动/选文字 · 滚轮滚动 · 可直接输入或粘贴',
      'popout.live': '弹出实时画面',
      'popout.title': '内置浏览器 · 实时画面',
      'popout.disabled': '先打开一个页面才能弹出实时画面',
      'popout.hint': '点击画面操作 · 按住拖动/选文字 · 滚轮滚动 · 可直接输入或粘贴 · 此标签页只是实时投屏',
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
      'manager.navLabel': '浏览器管理',
      'manager.title': '浏览器管理',
      'manager.count': '运行中 {running} · 全部 {total}',
      'manager.refresh': '刷新',
      'manager.refreshing': '刷新中…',
      'manager.loading': '加载中…',
      'manager.empty': '还没有浏览器页面。在会话右侧栏打开“内置浏览器”后，会显示在这里。',
      'manager.error': '无法加载浏览器列表。',
      'manager.retry': '重试',
      'manager.openSession': '打开会话',
      'manager.openFailed': '无法打开该会话。',
      'manager.session': '会话 {name}',
      'manager.close': '关闭',
      'manager.closing': '关闭中…',
      'manager.closeAll': '关闭全部运行中',
      'manager.closeAllConfirm': '关闭全部运行中的浏览器（{running} 个）？',
      'manager.closeAllConfirmAction': '全部关闭',
      'manager.closeAllCancel': '取消',
      'manager.closeAllProgress': '关闭中 {done}/{total}…',
      'manager.closeFailed': '关闭失败：{message}',
      'manager.closeFailedGeneric': '无法关闭此浏览器。',
      'manager.closeAllFailed': '有 {count} 个浏览器关闭失败：{details}',
      'manager.unknownPage': '未命名页面',
      'manager.status.running': 'Chromium 运行中',
      'manager.status.retained': '已停止但页面保留',
      'manager.status.stopped': '已停止',
      'manager.agent.running': 'Agent 运行中',
      'manager.agent.idle': 'Agent 空闲',
      'manager.panel.open': '侧栏面板打开',
      'manager.panel.closed': '侧栏面板已关闭',
      'manager.lastActive': '最后活动 {time}',
      'manager.workspace': '工作区 {name}',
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
      'toolbar.more': 'More',
      'toolbar.less': 'Less',
      'file.select': 'Open HTML in sidebar',
      'file.newTab': 'Open HTML in new tab',
      'file.placeholder': 'Choose HTML file…',
      'file.loading': 'Loading files…',
      'file.none': 'No HTML files in this workspace',
      'empty': 'Enter a URL or expand More to choose a workspace HTML file.',
      'frame.title': 'Built-in browser page',
      'loading': 'Loading…',
      'health.launching': 'Starting browser…', 'health.navigating': 'Loading page…',
      'health.waiting-frame': 'Page loaded; waiting for a live frame…',
      'health.recovering': 'Recovering the live view…',
      'health.stalled': 'The live view is temporarily unavailable',
      'health.background-target': 'The controlled page is in the background',
      'health.disconnected': 'Browser connection disconnected',
      'health.recover': 'Recover live view',
      'health.reload': 'Reload page',
      'tabs.label': 'Tabs',
      'tabs.switch': 'Switch tab',
      'tabs.close': 'Close tab',
      'live.hint': 'Click the page to interact · press and drag to select text or move controls · scroll with the wheel · type or paste',
      'popout.live': 'Pop out live view',
      'popout.title': 'Built-in browser · Live view',
      'popout.disabled': 'Open a page before popping out the live view',
      'popout.hint': 'Click the page to interact · press and drag to select text or move controls · scroll with the wheel · type or paste · This tab is a live mirror',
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
      'manager.navLabel': 'Browser manager',
      'manager.title': 'Browser manager',
      'manager.count': 'Running {running} · Total {total}',
      'manager.refresh': 'Refresh',
      'manager.refreshing': 'Refreshing…',
      'manager.loading': 'Loading…',
      'manager.empty': 'No browser pages yet. Open the Built-in browser from a Session’s right sidebar and it will appear here.',
      'manager.error': 'Could not load the browser list.',
      'manager.retry': 'Retry',
      'manager.openSession': 'Open session',
      'manager.openFailed': 'Could not open that Session.',
      'manager.session': 'Session {name}',
      'manager.close': 'Close',
      'manager.closing': 'Closing…',
      'manager.closeAll': 'Close all running',
      'manager.closeAllConfirm': 'Close all running browsers ({running})?',
      'manager.closeAllConfirmAction': 'Close all',
      'manager.closeAllCancel': 'Cancel',
      'manager.closeAllProgress': 'Closing {done}/{total}…',
      'manager.closeFailed': 'Could not close: {message}',
      'manager.closeFailedGeneric': 'Could not close this browser.',
      'manager.closeAllFailed': 'Failed to close {count} browser(s): {details}',
      'manager.unknownPage': 'Untitled page',
      'manager.status.running': 'Chromium running',
      'manager.status.retained': 'Stopped, page retained',
      'manager.status.stopped': 'Stopped',
      'manager.agent.running': 'Agent running',
      'manager.agent.idle': 'Agent idle',
      'manager.panel.open': 'Sidebar panel open',
      'manager.panel.closed': 'Sidebar panel closed',
      'manager.lastActive': 'Last active {time}',
      'manager.workspace': 'Workspace {name}',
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
      'toolbar.more': 'その他',
      'toolbar.less': '閉じる',
      'file.select': 'サイドバーで HTML を開く',
      'file.newTab': '新しいタブで HTML を開く',
      'file.placeholder': 'HTML ファイルを選択…',
      'file.loading': 'ファイルを読み込み中…',
      'file.none': 'ワークスペースに HTML ファイルがありません',
      'empty': 'URL を入力するか、「その他」を開いてワークスペースの HTML ファイルを選択してください。',
      'frame.title': '内蔵ブラウザのページ',
      'loading': '読み込み中…',
      'health.launching': 'ブラウザを起動中…', 'health.navigating': 'ページを読み込み中…',
      'health.waiting-frame': 'ページを読み込みました。画面を待っています…', 'health.recovering': '画面を復元中…', 'health.stalled': '画面を取得できません', 'health.background-target': '制御中のページが背面です。復元中…', 'health.disconnected': 'ブラウザ接続が切断されました', 'health.recover': '画面を復元', 'health.reload': 'ページを再読み込み', 'tabs.label': 'タブ', 'tabs.switch': 'タブを切り替え', 'tabs.close': 'タブを閉じる',
      'live.hint': 'クリックで操作 · 押したままドラッグで選択・移動 · ホイールでスクロール · 入力・貼り付け可',
      'popout.live': 'ライブ表示をポップアウト',
      'popout.title': '内蔵ブラウザ · ライブ表示',
      'popout.disabled': 'ページを開くとライブ表示をポップアウトできます',
      'popout.hint': 'クリックで操作 · 押したままドラッグで選択・移動 · ホイールでスクロール · 入力・貼り付け可 · このタブはライブミラーです',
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
      'manager.navLabel': 'ブラウザ管理',
      'manager.title': 'ブラウザ管理',
      'manager.count': '実行中 {running} · 合計 {total}',
      'manager.refresh': '更新',
      'manager.refreshing': '更新中…',
      'manager.loading': '読み込み中…',
      'manager.empty': 'ブラウザのページはまだありません。セッションの右サイドバーで「内蔵ブラウザ」を開くと、ここに表示されます。',
      'manager.error': 'ブラウザ一覧を読み込めませんでした。',
      'manager.retry': '再試行',
      'manager.openSession': 'セッションを開く',
      'manager.openFailed': 'このセッションを開けませんでした。',
      'manager.session': 'セッション {name}',
      'manager.close': '閉じる',
      'manager.closing': '閉じています…',
      'manager.closeAll': '実行中をすべて閉じる',
      'manager.closeAllConfirm': '実行中のブラウザ（{running} 件）をすべて閉じますか？',
      'manager.closeAllConfirmAction': 'すべて閉じる',
      'manager.closeAllCancel': 'キャンセル',
      'manager.closeAllProgress': '閉じています {done}/{total}…',
      'manager.closeFailed': '閉じられませんでした: {message}',
      'manager.closeFailedGeneric': 'このブラウザを閉じられませんでした。',
      'manager.closeAllFailed': '{count} 件のブラウザを閉じられませんでした: {details}',
      'manager.unknownPage': '無題のページ',
      'manager.status.running': 'Chromium 実行中',
      'manager.status.retained': '停止済み（ページ保持）',
      'manager.status.stopped': '停止済み',
      'manager.agent.running': 'Agent 実行中',
      'manager.agent.idle': 'Agent 待機中',
      'manager.panel.open': 'サイドバーパネル表示中',
      'manager.panel.closed': 'サイドバーパネル非表示',
      'manager.lastActive': '最終アクティビティ {time}',
      'manager.workspace': 'ワークスペース {name}',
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
      'toolbar.more': 'Más',
      'toolbar.less': 'Menos',
      'file.select': 'Abrir HTML en la barra lateral',
      'file.newTab': 'Abrir HTML en otra pestaña',
      'file.placeholder': 'Elegir archivo HTML…',
      'file.loading': 'Cargando archivos…',
      'file.none': 'No hay archivos HTML en este espacio de trabajo',
      'empty': 'Introduce una URL o abre «Más» para elegir un archivo HTML del espacio de trabajo.',
      'frame.title': 'Página del navegador integrado',
      'loading': 'Cargando…',
      'health.launching': 'Iniciando el navegador…', 'health.navigating': 'Cargando la página…',
      'health.waiting-frame': 'Página cargada; esperando la imagen…', 'health.recovering': 'Recuperando la imagen…', 'health.stalled': 'La imagen no está disponible temporalmente', 'health.background-target': 'La página controlada está en segundo plano; recuperando…', 'health.disconnected': 'La conexión del navegador se desconectó', 'health.recover': 'Recuperar imagen', 'health.reload': 'Recargar página', 'tabs.label': 'Pestañas', 'tabs.switch': 'Cambiar pestaña', 'tabs.close': 'Cerrar pestaña',
      'live.hint': 'Haz clic para interactuar · mantén pulsado y arrastra para seleccionar o mover · rueda para desplazar · escribe o pega',
      'popout.live': 'Mostrar vista en vivo aparte',
      'popout.title': 'Navegador integrado · Vista en vivo',
      'popout.disabled': 'Abre una página para mostrar su vista en vivo',
      'popout.hint': 'Haz clic para interactuar · mantén pulsado y arrastra para seleccionar o mover · rueda para desplazar · escribe o pega · Esta pestaña es un espejo en vivo',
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
      'manager.navLabel': 'Gestor de navegador',
      'manager.title': 'Gestor de navegador',
      'manager.count': 'En ejecución {running} · Total {total}',
      'manager.refresh': 'Actualizar',
      'manager.refreshing': 'Actualizando…',
      'manager.loading': 'Cargando…',
      'manager.empty': 'Aún no hay páginas del navegador. Abre el Navegador integrado en la barra lateral derecha de una sesión y aparecerá aquí.',
      'manager.error': 'No se pudo cargar la lista de navegadores.',
      'manager.retry': 'Reintentar',
      'manager.openSession': 'Abrir sesión',
      'manager.openFailed': 'No se pudo abrir esa sesión.',
      'manager.session': 'Sesión {name}',
      'manager.close': 'Cerrar',
      'manager.closing': 'Cerrando…',
      'manager.closeAll': 'Cerrar todos los activos',
      'manager.closeAllConfirm': '¿Cerrar todos los navegadores en ejecución ({running})?',
      'manager.closeAllConfirmAction': 'Cerrar todos',
      'manager.closeAllCancel': 'Cancelar',
      'manager.closeAllProgress': 'Cerrando {done}/{total}…',
      'manager.closeFailed': 'No se pudo cerrar: {message}',
      'manager.closeFailedGeneric': 'No se pudo cerrar este navegador.',
      'manager.closeAllFailed': 'No se pudieron cerrar {count} navegador(es): {details}',
      'manager.unknownPage': 'Página sin título',
      'manager.status.running': 'Chromium en ejecución',
      'manager.status.retained': 'Detenido, página retenida',
      'manager.status.stopped': 'Detenido',
      'manager.agent.running': 'Agent en ejecución',
      'manager.agent.idle': 'Agent inactivo',
      'manager.panel.open': 'Panel lateral abierto',
      'manager.panel.closed': 'Panel lateral cerrado',
      'manager.lastActive': 'Última actividad {time}',
      'manager.workspace': 'Espacio de trabajo {name}',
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
      'toolbar.more': 'Plus',
      'toolbar.less': 'Moins',
      'file.select': 'HTML dans la barre latérale',
      'file.newTab': 'HTML dans un nouvel onglet',
      'file.placeholder': 'Choisir un fichier HTML…',
      'file.loading': 'Chargement des fichiers…',
      'file.none': 'Aucun fichier HTML dans cet espace de travail',
      'empty': 'Saisissez une URL ou ouvrez « Plus » pour choisir un fichier HTML de l’espace de travail.',
      'frame.title': 'Page du navigateur intégré',
      'loading': 'Chargement…',
      'health.launching': 'Démarrage du navigateur…', 'health.navigating': 'Chargement de la page…',
      'health.waiting-frame': 'Page chargée ; attente de l’image…', 'health.recovering': 'Récupération de l’image…', 'health.stalled': 'Image temporairement indisponible', 'health.background-target': 'La page contrôlée est en arrière-plan ; récupération…', 'health.disconnected': 'Connexion au navigateur interrompue', 'health.recover': 'Récupérer l’image', 'health.reload': 'Recharger la page', 'tabs.label': 'Onglets', 'tabs.switch': 'Changer d’onglet', 'tabs.close': 'Fermer l’onglet',
      'live.hint': 'Cliquez pour interagir · maintenez le bouton et glissez pour sélectionner ou déplacer · molette pour défiler · saisissez ou collez',
      'popout.live': 'Afficher la vue en direct à part',
      'popout.title': 'Navigateur intégré · Vue en direct',
      'popout.disabled': 'Ouvrez une page pour afficher sa vue en direct',
      'popout.hint': 'Cliquez pour agir · maintenez le bouton et glissez pour sélectionner ou déplacer · molette pour défiler · saisissez ou collez · Cet onglet est un miroir en direct',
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
      'manager.navLabel': 'Gestionnaire de navigateur',
      'manager.title': 'Gestionnaire de navigateur',
      'manager.count': 'En cours {running} · Total {total}',
      'manager.refresh': 'Actualiser',
      'manager.refreshing': 'Actualisation…',
      'manager.loading': 'Chargement…',
      'manager.empty': 'Aucune page de navigateur pour le moment. Ouvrez le Navigateur intégré dans la barre latérale droite d’une session pour la voir apparaître ici.',
      'manager.error': 'Impossible de charger la liste des navigateurs.',
      'manager.retry': 'Réessayer',
      'manager.openSession': 'Ouvrir la session',
      'manager.openFailed': 'Impossible d’ouvrir cette session.',
      'manager.session': 'Session {name}',
      'manager.close': 'Fermer',
      'manager.closing': 'Fermeture…',
      'manager.closeAll': 'Fermer tous les navigateurs en cours',
      'manager.closeAllConfirm': 'Fermer les {running} navigateur(s) en cours ?',
      'manager.closeAllConfirmAction': 'Tout fermer',
      'manager.closeAllCancel': 'Annuler',
      'manager.closeAllProgress': 'Fermeture {done}/{total}…',
      'manager.closeFailed': 'Impossible de fermer : {message}',
      'manager.closeFailedGeneric': 'Impossible de fermer ce navigateur.',
      'manager.closeAllFailed': 'Impossible de fermer {count} navigateur(s) : {details}',
      'manager.unknownPage': 'Page sans titre',
      'manager.status.running': 'Chromium en cours',
      'manager.status.retained': 'Arrêté, page conservée',
      'manager.status.stopped': 'Arrêté',
      'manager.agent.running': 'Agent en cours',
      'manager.agent.idle': 'Agent inactif',
      'manager.panel.open': 'Panneau latéral ouvert',
      'manager.panel.closed': 'Panneau latéral fermé',
      'manager.lastActive': 'Dernière activité {time}',
      'manager.workspace': 'Espace de travail {name}',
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
      'toolbar.more': 'Mehr',
      'toolbar.less': 'Weniger',
      'file.select': 'HTML in der Seitenleiste öffnen',
      'file.newTab': 'HTML in neuem Tab öffnen',
      'file.placeholder': 'HTML-Datei wählen…',
      'file.loading': 'Dateien werden geladen…',
      'file.none': 'Keine HTML-Dateien im Arbeitsbereich',
      'empty': 'Gib eine URL ein oder öffne „Mehr“, um eine HTML-Datei aus dem Arbeitsbereich auszuwählen.',
      'frame.title': 'Seite des integrierten Browsers',
      'loading': 'Lädt…',
      'health.launching': 'Browser wird gestartet…', 'health.navigating': 'Seite wird geladen…',
      'health.waiting-frame': 'Seite geladen; warte auf Livebild…', 'health.recovering': 'Livebild wird wiederhergestellt…', 'health.stalled': 'Livebild vorübergehend nicht verfügbar', 'health.background-target': 'Die gesteuerte Seite ist im Hintergrund; wird wiederhergestellt…', 'health.disconnected': 'Browserverbindung getrennt', 'health.recover': 'Livebild wiederherstellen', 'health.reload': 'Seite neu laden', 'tabs.label': 'Tabs', 'tabs.switch': 'Tab wechseln', 'tabs.close': 'Tab schließen',
      'live.hint': 'Klicken zum Bedienen · gedrückt halten und ziehen zum Auswählen oder Verschieben · Rad zum Scrollen · tippen oder einfügen',
      'popout.live': 'Live-Ansicht herauslösen',
      'popout.title': 'Integrierter Browser · Live-Ansicht',
      'popout.disabled': 'Öffne eine Seite, um die Live-Ansicht herauszulösen',
      'popout.hint': 'Klicken zum Bedienen · gedrückt halten und ziehen zum Auswählen oder Verschieben · Rad zum Scrollen · tippen oder einfügen · Dieser Tab ist eine Live-Spiegelung',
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
      'manager.navLabel': 'Browserverwaltung',
      'manager.title': 'Browserverwaltung',
      'manager.count': 'Laufend {running} · Gesamt {total}',
      'manager.refresh': 'Aktualisieren',
      'manager.refreshing': 'Wird aktualisiert…',
      'manager.loading': 'Wird geladen…',
      'manager.empty': 'Noch keine Browserseiten. Öffne den Integrierten Browser in der rechten Seitenleiste einer Sitzung; er erscheint dann hier.',
      'manager.error': 'Die Browserliste konnte nicht geladen werden.',
      'manager.retry': 'Erneut versuchen',
      'manager.openSession': 'Sitzung öffnen',
      'manager.openFailed': 'Diese Sitzung konnte nicht geöffnet werden.',
      'manager.session': 'Sitzung {name}',
      'manager.close': 'Schließen',
      'manager.closing': 'Wird geschlossen…',
      'manager.closeAll': 'Alle laufenden schließen',
      'manager.closeAllConfirm': 'Alle laufenden Browser ({running}) schließen?',
      'manager.closeAllConfirmAction': 'Alle schließen',
      'manager.closeAllCancel': 'Abbrechen',
      'manager.closeAllProgress': 'Schließen {done}/{total}…',
      'manager.closeFailed': 'Konnte nicht geschlossen werden: {message}',
      'manager.closeFailedGeneric': 'Dieser Browser konnte nicht geschlossen werden.',
      'manager.closeAllFailed': '{count} Browser konnten nicht geschlossen werden: {details}',
      'manager.unknownPage': 'Unbenannte Seite',
      'manager.status.running': 'Chromium läuft',
      'manager.status.retained': 'Gestoppt, Seite beibehalten',
      'manager.status.stopped': 'Gestoppt',
      'manager.agent.running': 'Agent läuft',
      'manager.agent.idle': 'Agent im Leerlauf',
      'manager.panel.open': 'Seitenleistenpanel geöffnet',
      'manager.panel.closed': 'Seitenleistenpanel geschlossen',
      'manager.lastActive': 'Zuletzt aktiv {time}',
      'manager.workspace': 'Arbeitsbereich {name}',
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
      'toolbar.more': 'Ещё',
      'toolbar.less': 'Свернуть',
      'file.select': 'HTML на боковой панели',
      'file.newTab': 'HTML в новой вкладке',
      'file.placeholder': 'Выбрать HTML-файл…',
      'file.loading': 'Загрузка файлов…',
      'file.none': 'В рабочей области нет HTML-файлов',
      'empty': 'Введите URL или откройте «Ещё», чтобы выбрать HTML-файл из рабочей области.',
      'frame.title': 'Страница встроенного браузера',
      'loading': 'Загрузка…',
      'health.launching': 'Запуск браузера…', 'health.navigating': 'Загрузка страницы…',
      'health.waiting-frame': 'Страница загружена; ожидается кадр…', 'health.recovering': 'Восстановление изображения…', 'health.stalled': 'Изображение временно недоступно', 'health.background-target': 'Управляемая страница в фоне; восстановление…', 'health.disconnected': 'Соединение с браузером разорвано', 'health.recover': 'Восстановить изображение', 'health.reload': 'Перезагрузить страницу', 'tabs.label': 'Вкладки', 'tabs.switch': 'Переключить вкладку', 'tabs.close': 'Закрыть вкладку',
      'live.hint': 'Клик — действие · удерживайте и перетаскивайте для выделения или перемещения · колесо — прокрутка · ввод или вставка',
      'popout.live': 'Открыть живую трансляцию',
      'popout.title': 'Встроенный браузер · Живая трансляция',
      'popout.disabled': 'Откройте страницу, чтобы открыть живую трансляцию',
      'popout.hint': 'Клик — действие · удерживайте и перетаскивайте для выделения или перемещения · колесо — прокрутка · ввод или вставка · Эта вкладка — живое зеркало',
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
      'manager.navLabel': 'Менеджер браузеров',
      'manager.title': 'Менеджер браузеров',
      'manager.count': 'Запущено {running} · Всего {total}',
      'manager.refresh': 'Обновить',
      'manager.refreshing': 'Обновление…',
      'manager.loading': 'Загрузка…',
      'manager.empty': 'Страниц браузера пока нет. Откройте «Встроенный браузер» в правой боковой панели сессии, и они появятся здесь.',
      'manager.error': 'Не удалось загрузить список браузеров.',
      'manager.retry': 'Повторить',
      'manager.openSession': 'Открыть сессию',
      'manager.openFailed': 'Не удалось открыть эту сессию.',
      'manager.session': 'Сессия {name}',
      'manager.close': 'Закрыть',
      'manager.closing': 'Закрытие…',
      'manager.closeAll': 'Закрыть все запущенные',
      'manager.closeAllConfirm': 'Закрыть все запущенные браузеры ({running})?',
      'manager.closeAllConfirmAction': 'Закрыть все',
      'manager.closeAllCancel': 'Отмена',
      'manager.closeAllProgress': 'Закрытие {done}/{total}…',
      'manager.closeFailed': 'Не удалось закрыть: {message}',
      'manager.closeFailedGeneric': 'Не удалось закрыть этот браузер.',
      'manager.closeAllFailed': 'Не удалось закрыть браузеры ({count}): {details}',
      'manager.unknownPage': 'Страница без названия',
      'manager.status.running': 'Chromium запущен',
      'manager.status.retained': 'Остановлен, страница сохранена',
      'manager.status.stopped': 'Остановлен',
      'manager.agent.running': 'Агент работает',
      'manager.agent.idle': 'Агент ожидает',
      'manager.panel.open': 'Боковая панель открыта',
      'manager.panel.closed': 'Боковая панель закрыта',
      'manager.lastActive': 'Последняя активность {time}',
      'manager.workspace': 'Рабочая область {name}',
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
      'toolbar.more': 'Mais',
      'toolbar.less': 'Menos',
      'file.select': 'Abrir HTML na barra lateral',
      'file.newTab': 'Abrir HTML em nova aba',
      'file.placeholder': 'Escolher arquivo HTML…',
      'file.loading': 'Carregando arquivos…',
      'file.none': 'Nenhum arquivo HTML neste espaço de trabalho',
      'empty': 'Digite uma URL ou abra “Mais” para escolher um arquivo HTML do espaço de trabalho.',
      'frame.title': 'Página do navegador integrado',
      'loading': 'Carregando…',
      'health.launching': 'Iniciando o navegador…', 'health.navigating': 'Carregando página…',
      'health.waiting-frame': 'Página carregada; aguardando a imagem…', 'health.recovering': 'Restaurando a imagem…', 'health.stalled': 'A imagem está temporariamente indisponível', 'health.background-target': 'A página controlada está em segundo plano; restaurando…', 'health.disconnected': 'A conexão do navegador foi encerrada', 'health.recover': 'Restaurar imagem', 'health.reload': 'Recarregar página', 'tabs.label': 'Abas', 'tabs.switch': 'Trocar aba', 'tabs.close': 'Fechar aba',
      'live.hint': 'Clique para interagir · mantenha pressionado e arraste para selecionar ou mover · roda para rolar · digite ou cole',
      'popout.live': 'Destacar visualização ao vivo',
      'popout.title': 'Navegador integrado · Visualização ao vivo',
      'popout.disabled': 'Abra uma página para destacar a visualização ao vivo',
      'popout.hint': 'Clique para interagir · mantenha pressionado e arraste para selecionar ou mover · roda para rolar · digite ou cole · Esta aba é um espelho ao vivo',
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
      'manager.navLabel': 'Gerenciador de navegadores',
      'manager.title': 'Gerenciador de navegadores',
      'manager.count': 'Em execução {running} · Total {total}',
      'manager.refresh': 'Atualizar',
      'manager.refreshing': 'Atualizando…',
      'manager.loading': 'Carregando…',
      'manager.empty': 'Ainda não há páginas do navegador. Abra o Navegador integrado na barra lateral direita de uma sessão e ela aparecerá aqui.',
      'manager.error': 'Não foi possível carregar a lista de navegadores.',
      'manager.retry': 'Tentar novamente',
      'manager.openSession': 'Abrir sessão',
      'manager.openFailed': 'Não foi possível abrir essa sessão.',
      'manager.session': 'Sessão {name}',
      'manager.close': 'Fechar',
      'manager.closing': 'Fechando…',
      'manager.closeAll': 'Fechar todos em execução',
      'manager.closeAllConfirm': 'Fechar todos os navegadores em execução ({running})?',
      'manager.closeAllConfirmAction': 'Fechar todos',
      'manager.closeAllCancel': 'Cancelar',
      'manager.closeAllProgress': 'Fechando {done}/{total}…',
      'manager.closeFailed': 'Não foi possível fechar: {message}',
      'manager.closeFailedGeneric': 'Não foi possível fechar este navegador.',
      'manager.closeAllFailed': 'Não foi possível fechar {count} navegador(es): {details}',
      'manager.unknownPage': 'Página sem título',
      'manager.status.running': 'Chromium em execução',
      'manager.status.retained': 'Parado, página mantida',
      'manager.status.stopped': 'Parado',
      'manager.agent.running': 'Agent em execução',
      'manager.agent.idle': 'Agent ocioso',
      'manager.panel.open': 'Painel lateral aberto',
      'manager.panel.closed': 'Painel lateral fechado',
      'manager.lastActive': 'Última atividade {time}',
      'manager.workspace': 'Espaço de trabalho {name}',
    }
    const dictionaries = { zh, en, ja, es, fr, de, ru, pt }

    function shortSessionId(value) {
      const text = String(value == null ? '' : value)
      return text.length > 8 ? text.slice(0, 8) : text
    }

    function formatActivityTime(value) {
      if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return ''
      try { return new Date(value).toLocaleString() } catch { return '' }
    }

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
  <img id="bb-frame" alt="" draggable="false" hidden>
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
  var serial = -1
  var blocked = true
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
    if (message.type === 'input') {
      if (!hasFrame || (blocked && message.event.type !== 'pointerUp')) return
      message.serial = serial
    }
    try { if (window.opener) window.opener.postMessage(message, '*') } catch (e) { /* opener may be gone */ }
  }
  function showPlaceholder(text) {
    if (hasFrame) return
    placeholder.hidden = false
    placeholder.textContent = text || ''
  }
  function applyFrame(message) {
    if (!message || typeof message.data !== 'string' || message.data.length === 0) return
    img.src = 'data:' + (message.mime === 'image/png' ? 'image/png' : 'image/jpeg') + ';base64,' + message.data
    img.hidden = false
    img.className = ''
    blocked = false
    hasFrame = true
    placeholder.hidden = true
    width = Number(message.width) || width
    height = Number(message.height) || height
    if (typeof message.target === 'string') targetEl.textContent = message.target
    statusEl.textContent = T.live || ''
  }
  function applyHeartbeat(message) {
    if (typeof message.target === 'string') targetEl.textContent = message.target
    blocked = !message.open || !!message.status
    if (message.open) {
      statusEl.textContent = message.status || (hasFrame ? (T.live || '') : (T.waiting || ''))
      if (hasFrame) img.className = blocked ? 'dim' : ''
      else showPlaceholder(message.status || T.waiting)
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
    if (typeof message.serial === 'number') {
      if (message.serial < serial) return
      if (message.serial !== serial) {
        serial = message.serial
        hasFrame = false
        img.hidden = true
        img.removeAttribute('src')
        if (dragTimer !== null) clearTimeout(dragTimer)
        if (wheelTimer !== null) clearTimeout(wheelTimer)
        dragTimer = drag = wheelTimer = wheel = null
      }
    }
    lastMessageAt = Date.now()
    if (message.type === 'frame') applyFrame(message)
    else if (message.type === 'heartbeat') applyHeartbeat(message)
    else if (message.type === 'disconnected') {
      blocked = true
      statusEl.textContent = T.disconnected || ''
      if (hasFrame) img.className = 'dim'
      else showPlaceholder(T.disconnected)
    }
  })
  setInterval(function () {
    if (Date.now() - lastMessageAt > 5000) {
      blocked = true
      statusEl.textContent = T.disconnected || ''
      if (hasFrame) img.className = 'dim'
      else showPlaceholder(T.disconnected)
    }
  }, 1000)
  function mapPoint(event, clamp) {
    var rect = img.getBoundingClientRect()
    if (!hasFrame || blocked || rect.width <= 0 || rect.height <= 0) return null
    var scale = Math.min(rect.width / width, rect.height / height)
    if (!(scale > 0)) return null
    var shownWidth = width * scale
    var shownHeight = height * scale
    var left = rect.left + (rect.width - shownWidth) / 2
    var top = rect.top + (rect.height - shownHeight) / 2
    var x = (event.clientX - left) / scale
    var y = (event.clientY - top) / scale
    if (clamp) {
      x = Math.max(0, Math.min(width - 1, x))
      y = Math.max(0, Math.min(height - 1, y))
      return { x: x, y: y }
    }
    if (x < 0 || y < 0 || x > width || y > height) return null
    return { x: x, y: y }
  }
  function focusProxy() {
    try { proxy.focus({ preventScroll: true }) } catch (e) { try { proxy.focus() } catch (e2) { /* ignore */ } }
  }
  var drag = null
  var dragTimer = null
  function buttonNameOf(event) {
    return event.button === 1 ? 'middle' : event.button === 2 ? 'right' : 'left'
  }
  function buttonMaskOf(button) {
    return button === 'left' ? 1 : button === 'right' ? 2 : 4
  }
  function modifiersOf(event) {
    return (event.altKey ? 1 : 0) | (event.ctrlKey ? 2 : 0) | (event.metaKey ? 4 : 0) | (event.shiftKey ? 8 : 0)
  }
  function flushDragMove() {
    if (drag === null) return
    if (dragTimer !== null) { clearTimeout(dragTimer); dragTimer = null }
    if (!drag.pending) return
    drag.pending = false
    post({ type: 'input', event: { type: 'pointerMove', x: drag.x, y: drag.y, button: drag.button, modifiers: drag.modifiers } })
  }
  function finishDrag(event) {
    if (drag === null) return
    if (dragTimer !== null) { clearTimeout(dragTimer); dragTimer = null }
    var point = event ? mapPoint(event, true) : null
    if (point !== null) { drag.x = point.x; drag.y = point.y }
    if (event) drag.modifiers = modifiersOf(event)
    if (drag.moved) {
      post({ type: 'input', event: { type: 'pointerMove', x: drag.x, y: drag.y, button: drag.button, modifiers: drag.modifiers } })
    }
    post({ type: 'input', event: {
      type: 'pointerUp', x: drag.x, y: drag.y, button: drag.button, clickCount: drag.clickCount, modifiers: drag.modifiers,
    } })
    drag = null
  }
  img.addEventListener('mousedown', function (event) {
    if (event.button !== 0 && event.button !== 1 && event.button !== 2) return
    event.preventDefault()
    focusProxy()
    if (drag !== null) return
    var point = mapPoint(event)
    if (point === null) return
    var button = buttonNameOf(event)
    drag = {
      button: button,
      buttons: buttonMaskOf(button),
      eventButton: event.button,
      clickCount: event.detail || 1,
      modifiers: modifiersOf(event),
      x: point.x,
      y: point.y,
      pending: false,
      moved: false,
    }
    post({ type: 'input', event: {
      type: 'pointerDown', x: point.x, y: point.y, button: button, clickCount: drag.clickCount, modifiers: drag.modifiers,
    } })
  })
  window.addEventListener('mousemove', function (event) {
    if (drag === null) return
    var point = mapPoint(event, true)
    if (point === null) return
    if (point.x !== drag.x || point.y !== drag.y) drag.moved = true
    drag.x = point.x
    drag.y = point.y
    drag.modifiers = modifiersOf(event)
    drag.pending = true
    if (dragTimer !== null) return
    dragTimer = setTimeout(function () {
      dragTimer = null
      flushDragMove()
    }, 30)
  })
  window.addEventListener('mouseup', function (event) {
    if (drag === null) return
    if (event.button !== drag.eventButton && (event.buttons & drag.buttons) !== 0) return
    finishDrag(event)
  })
  window.addEventListener('blur', function () { if (drag !== null) finishDrag(null) })
  window.addEventListener('pagehide', function () { if (drag !== null) finishDrag(null) })
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && drag !== null) finishDrag(null)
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
      .dsh-bb-toolbar { display: flex; gap: 6px; align-items: center; padding: 8px; border-bottom: 1px solid var(--dsw-alias-border-l2); }
      .dsh-bb-more { flex-wrap: wrap; max-height: 45%; overflow: auto; }
      .dsh-bb-tabs { flex-wrap: wrap; }
      .dsh-bb-tabs .dsh-bb-select { flex: 1 1 100px; width: auto; }
      .dsh-bb-health { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 12px; text-align: center; overflow-wrap: anywhere; }
      .dsh-bb-health-actions { display: flex; flex-wrap: wrap; gap: 6px; justify-content: center; }
      .dsh-bb-more .dsh-bb-btn { max-width: 100%; text-overflow: ellipsis; overflow: hidden; }
      .dsh-bb-files { display: flex; flex-wrap: wrap; flex: 1 0 100%; gap: 6px; min-width: 0; }
      .dsh-bb-files label { display: flex; flex-direction: column; flex: 1 1 146px; min-width: 0; gap: 3px; font-size: 12px; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
      .dsh-bb-toggle::after { content: ''; display: inline-block; width: 5px; height: 5px; margin: 0 0 3px 7px; border: solid currentColor; border-width: 0 1.5px 1.5px 0; transform: rotate(45deg); }
      .dsh-bb-toggle[aria-expanded=true]::after { transform: rotate(225deg); margin-bottom: 0; }
      .dsh-bb-input { flex: 1 1 150px; min-width: 0; height: 28px; box-sizing: border-box; padding: 0 8px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 8px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font-size: 13px; outline: none; }
      .dsh-bb-input:focus { border-color: var(--dsw-alias-border-selected); }
      .dsh-bb-input::placeholder { color: var(--dsw-alias-label-tertiary); }
      .dsh-bb-select { min-width: 0; width: 100%; height: 28px; box-sizing: border-box; padding: 0 6px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 8px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font-size: 12px; }
      .dsh-bb-select:focus-visible, .dsh-bb-btn:focus-visible { outline: 2px solid var(--dsw-alias-border-selected); outline-offset: 1px; }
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

    const MANAGER_CSS = `
      .dsh-bbm-root { box-sizing: border-box; height: 100%; min-height: 0; overflow-y: auto; padding: 26px 16px 20px; background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary); font-size: 13px; line-height: 1.45; }
      .dsh-bbm-inner { max-width: 920px; margin: 0 auto; }
      .dsh-bbm-header { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 10px 16px; margin-bottom: 14px; }
      .dsh-bbm-heading { display: flex; align-items: flex-start; gap: 10px; min-width: 0; flex: 1 1 260px; }
      .dsh-bbm-heading > svg { margin-top: 3px; color: var(--dsw-alias-label-secondary); }
      .dsh-bbm-titles { min-width: 0; }
      .dsh-bbm-title { margin: 0; font-size: 20px; font-weight: 500; line-height: 28px; overflow-wrap: anywhere; }
      .dsh-bbm-count { margin-top: 1px; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; }
      .dsh-bbm-toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
      .dsh-bbm-btn { box-sizing: border-box; min-height: 30px; padding: 4px 11px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 8px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font: inherit; font-size: 12px; line-height: 18px; cursor: pointer; white-space: nowrap; }
      .dsh-bbm-btn:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); }
      .dsh-bbm-btn:focus-visible { outline: 2px solid var(--dsw-alias-border-selected); outline-offset: 1px; }
      .dsh-bbm-btn:disabled { opacity: 0.5; cursor: default; }
      .dsh-bbm-btn-danger { border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 40%, var(--dsw-alias-border-l2)); color: var(--dsw-alias-state-error-primary); }
      .dsh-bbm-error { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-bottom: 12px; padding: 8px 10px; border: 1px solid color-mix(in srgb, var(--dsw-alias-state-error-primary) 35%, var(--dsw-alias-border-l2)); border-radius: 8px; background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 7%, var(--dsw-alias-bg-layer-1)); color: var(--dsw-alias-state-error-primary); font-size: 12px; overflow-wrap: anywhere; }
      .dsh-bbm-error > span { flex: 1 1 200px; min-width: 0; }
      .dsh-bbm-confirm { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-bottom: 12px; padding: 9px 10px; border: 1px solid color-mix(in srgb, var(--dsw-alias-state-warn-primary) 45%, var(--dsw-alias-border-l2)); border-radius: 8px; background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 8%, var(--dsw-alias-bg-layer-1)); font-size: 12px; }
      .dsh-bbm-confirm-text { flex: 1 1 220px; min-width: 0; color: var(--dsw-alias-label-primary); overflow-wrap: anywhere; }
      .dsh-bbm-progress { flex: 1 1 100%; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; }
      .dsh-bbm-list { display: flex; flex-direction: column; gap: 10px; }
      .dsh-bbm-card { display: flex; flex-direction: column; gap: 8px; min-width: 0; padding: 12px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 10px; background: var(--dsw-alias-bg-layer-1); }
      .dsh-bbm-card.is-running { border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 35%, var(--dsw-alias-border-l2)); }
      .dsh-bbm-card-top { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 10px 14px; }
      .dsh-bbm-card-main { flex: 1 1 280px; min-width: 0; }
      .dsh-bbm-page-title { margin: 0; font-size: 14px; font-weight: 600; line-height: 20px; overflow-wrap: anywhere; }
      .dsh-bbm-url { margin-top: 2px; color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 16px; overflow-wrap: anywhere; word-break: break-all; }
      .dsh-bbm-session { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 10px; margin-top: 6px; min-width: 0; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; }
      .dsh-bbm-session-name { color: var(--dsw-alias-label-primary); font-weight: 500; overflow-wrap: anywhere; }
      .dsh-bbm-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; flex: 0 1 auto; }
      .dsh-bbm-badges { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
      .dsh-bbm-badge { display: inline-flex; align-items: center; gap: 5px; padding: 1px 7px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 999px; background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 18px; white-space: nowrap; }
      .dsh-bbm-badge::before { content: ""; flex: none; width: 6px; height: 6px; border-radius: 50%; background: currentColor; opacity: 0.7; }
      .dsh-bbm-badge.is-ok { color: var(--dsw-alias-state-success-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 35%, var(--dsw-alias-border-l2)); }
      .dsh-bbm-badge.is-warn { color: var(--dsw-alias-state-warn-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 38%, var(--dsw-alias-border-l2)); }
      .dsh-bbm-badge.is-active { color: var(--dsw-alias-brand-primary); border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 38%, var(--dsw-alias-border-l2)); }
      .dsh-bbm-meta { display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 12px; color: var(--dsw-alias-label-tertiary); font-size: 11px; line-height: 16px; }
      .dsh-bbm-row-error { padding: 6px 8px; border-radius: 6px; background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 8%, transparent); color: var(--dsw-alias-state-error-primary); font-size: 12px; overflow-wrap: anywhere; }
      .dsh-bbm-empty { padding: 28px 18px; border: 1px dashed var(--dsw-alias-border-l2); border-radius: 10px; color: var(--dsw-alias-label-secondary); text-align: center; line-height: 1.6; overflow-wrap: anywhere; }
      .dsh-bbm-loading { padding: 28px 18px; color: var(--dsw-alias-label-secondary); text-align: center; }
      @media (max-width: 520px) {
        .dsh-bbm-root { padding: 18px 10px 16px; }
        .dsh-bbm-card { padding: 10px; }
        .dsh-bbm-actions { width: 100%; }
        .dsh-bbm-actions .dsh-bbm-btn { flex: 1 1 auto; }
      }
    `

    function BrowserIcon(props) {
      const requested = props && typeof props.size === 'number' && props.size > 0 ? props.size : 16
      return h('svg', {
        width: requested, height: requested, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true,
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
      const [tabs, setTabs] = useState([])
      const [view, setView] = useState({ activeTabId: null, frameEpoch: 0, serial: 0 })
      const viewRef = useRef(view)
      const { activeTabId } = view
      const [health, setHealth] = useState('idle')
      const [healthError, setHealthError] = useState('')
      const [noFrame, setNoFrame] = useState(false)
      const [busy, setBusy] = useState(false)
      const [confirmTab, setConfirmTab] = useState(null)
      const [expanded, setExpanded] = useState(() => {
        try { return localStorage.getItem(TOOLBAR_KEY) === 'true' } catch { return false }
      })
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
      const framePoll = useRef({ fps: DEFAULT_FPS, started: -Infinity, busy: false })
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
      const dragRef = useRef(null)
      const inputQueueRef = useRef(Promise.resolve())
      const closedSeqRef = useRef(0)
      const popupRef = useRef(null)
      const pageLabelRef = useRef('')
      const popupStatus = useRef('')

      // A URL does not identify a page: a popup and its opener can share it.
      const resetView = useCallback((activeTabId, frameEpoch) => {
        const next = { activeTabId, frameEpoch, serial: viewRef.current.serial + 1 }
        viewRef.current = next
        setView(next)
        setConfirmTab(null)
        if (dragRef.current?.timer != null) clearTimeout(dragRef.current.timer)
        dragRef.current = null
        if (wheelTimerRef.current !== null) clearTimeout(wheelTimerRef.current)
        wheelRef.current = wheelTimerRef.current = null
        frameRef.current = null
        frameSeqRef.current = 0
        setFrame(null)
        setNoFrame(false)
      }, [])

      const clearLocal = useCallback(() => {
        targetRef.current = null
        resetView(null, 0)
        setTarget(null)
        setDraft('')
        setError('')
        setLoading(false)
        setCanGoBack(false)
        setCanGoForward(false)
        setCurrentUrl('')
        setPendingTarget(null)
        setTabs([])
        setHealth('idle')
        setHealthError('')
        try { localStorage.removeItem(STORAGE_PREFIX + sessionId) } catch { /* storage unavailable */ }
      }, [sessionId, resetView])

      const applyServerState = useCallback((serverState, forceReset = false) => {
        if (!serverState) return
        if (serverState.maxFps !== undefined) framePoll.current.fps = frameRate(serverState.maxFps)
        closedSeqRef.current = Math.max(closedSeqRef.current, Number(serverState.closedSeq) || 0)
        if (!serverState.mode) { clearLocal(); return }
        setTabs(Array.isArray(serverState.tabs) ? serverState.tabs : [])
        const id = serverState.activeTabId ?? null
        const epoch = serverState.frameEpoch ?? 0
        setHealth(serverState.health || 'idle')
        setHealthError(serverState.lastError || '')
        const next = serverState.mode === 'file'
          ? { mode: 'file', filePath: serverState.filePath, previewToken: serverState.previewToken }
          : { mode: 'url', url: serverState.url }
        const previousKey = targetKey(targetRef.current)
        const nextKey = targetKey(next)
        targetRef.current = next
        setTarget(next)
        if (forceReset || nextKey !== previousKey || id !== viewRef.current.activeTabId || epoch !== viewRef.current.frameEpoch) resetView(id, epoch)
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
      }, [sessionId, clearLocal, resetView])

      const actionRequest = useCallback(async (endpoint, payload) => {
        if (pendingOpenRef.current) return
        const seq = ++requestSeqRef.current
        pendingOpenRef.current += 1
        setBusy(true)
        setConfirmTab(null)
        setError('')
        try {
          const result = await requestRef.current(endpoint, payload, abortRef.current?.signal)
          if (!aliveRef.current || seq !== requestSeqRef.current) return
          if (!result?.ok || !result.value) {
            setError(result?.error?.message || tRef.current('error.host'))
            return
          }
          applyServerState(result.value, true)
        } catch (_error) {
          if (aliveRef.current && seq === requestSeqRef.current) setError(tRef.current('error.host'))
        } finally {
          pendingOpenRef.current -= 1
          if (aliveRef.current) setBusy(false)
        }
      }, [applyServerState])

      const openTarget = useCallback(async (next) => {
        if (pendingOpenRef.current) return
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
          applyServerState(result.value, true)
        } catch (_error) {
          if (aliveRef.current && seq === requestSeqRef.current) setError(tRef.current('error.host'))
        } finally {
          pendingOpenRef.current = Math.max(0, pendingOpenRef.current - 1)
          if (seq === requestSeqRef.current) setPendingTarget(null)
        }
      }, [applyServerState])

      const doHistory = useCallback(action => actionRequest('history', { action }), [actionRequest])
      historyRef.current = doHistory

      const closePage = useCallback(async () => {
        if (pendingOpenRef.current) return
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
        // Serialize input so a press, its moves and the release can never
        // overtake each other, while wheel/key/text events share the queue.
        const captured = viewRef.current
        const release = event.type === 'pointerUp'
        if (!frameRef.current || (!release && (pendingOpenRef.current || popupStatus.current))) return
        const run = () => {
          if (captured !== viewRef.current || (!release && (pendingOpenRef.current || popupStatus.current))) return
          return requestRef.current('input', { event, activeTabId: captured.activeTabId, frameEpoch: captured.frameEpoch })
        }
        const queued = inputQueueRef.current.then(run, run)
        inputQueueRef.current = queued.then(() => undefined, () => undefined)
        queued.catch(() => { /* input is best-effort; the next frame shows the result */ })
      }, [])

      const postPopup = useCallback((message) => {
        const win = popupRef.current
        if (!win) return
        if (win.closed) {
          popupRef.current = null
          return
        }
        try {
          win.postMessage({ ...message, serial: viewRef.current.serial, status: popupStatus.current }, window.location.origin)
        } catch (_error) {
          popupRef.current = null
        }
      }, [])

      const mapPoint = useCallback((event, clamp = false) => {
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
        let x = (event.clientX - left) / scale
        let y = (event.clientY - top) / scale
        if (clamp === true) {
          x = Math.min(Math.max(x, 0), Math.max(0, current.width - 1))
          y = Math.min(Math.max(y, 0), Math.max(0, current.height - 1))
          return { x, y }
        }
        if (x < 0 || y < 0 || x > current.width || y > current.height) return null
        return { x, y }
      }, [])

      const targetKeyValue = target ? view.serial : 0

      const flushDragMove = useCallback(() => {
        const drag = dragRef.current
        if (drag === null) return
        if (drag.timer !== null) {
          clearTimeout(drag.timer)
          drag.timer = null
        }
        if (drag.pending !== true) return
        drag.pending = false
        sendInput({ type: 'pointerMove', x: drag.x, y: drag.y, button: drag.button, modifiers: drag.modifiers })
      }, [sendInput])

      const releaseDrag = useCallback((flush) => {
        const drag = dragRef.current
        if (drag === null) return
        if (flush === true && (drag.moved === true || drag.pending === true)) {
          drag.pending = true
          flushDragMove()
        }
        if (drag.timer !== null) {
          clearTimeout(drag.timer)
          drag.timer = null
        }
        dragRef.current = null
        sendInput({
          type: 'pointerUp',
          x: drag.x,
          y: drag.y,
          button: drag.button,
          clickCount: drag.clickCount,
          modifiers: drag.modifiers,
        })
      }, [flushDragMove, sendInput])

      const beginDrag = useCallback((event) => {
        if (event.button !== 0 && event.button !== 1 && event.button !== 2) return
        event.preventDefault()
        if (dragRef.current !== null) return
        if (inputRef.current !== null) {
          try { inputRef.current.focus({ preventScroll: true }) } catch { inputRef.current.focus() }
        }
        const point = mapPoint(event)
        if (point === null) return
        const button = mouseButtonName(event.button)
        const drag = {
          button,
          buttons: mouseButtonMask(button),
          eventButton: event.button,
          clickCount: Number(event.detail) || 1,
          modifiers: mouseModifiers(event),
          x: point.x,
          y: point.y,
          startX: point.x,
          startY: point.y,
          pending: false,
          moved: false,
          timer: null,
        }
        dragRef.current = drag
        sendInput({
          type: 'pointerDown',
          x: point.x,
          y: point.y,
          button,
          clickCount: drag.clickCount,
          modifiers: drag.modifiers,
        })
      }, [mapPoint, sendInput])

      // A drag may leave the image (or the panel) before the button is
      // released. Window-level move/up handlers clamp the point to the shared
      // viewport and guarantee a release on blur, hidden pages and target
      // changes so the page cannot be left with a button held down.
      useEffect(() => {
        if (!targetKeyValue) return undefined
        const onMove = (event) => {
          const drag = dragRef.current
          if (drag === null) return
          const point = mapPoint(event, true)
          if (point === null) return
          if (point.x !== drag.startX || point.y !== drag.startY) drag.moved = true
          drag.x = point.x
          drag.y = point.y
          drag.modifiers = mouseModifiers(event)
          drag.pending = true
          if (drag.timer !== null) return
          drag.timer = setTimeout(() => {
            const current = dragRef.current
            if (current === null || current !== drag) return
            current.timer = null
            flushDragMove()
          }, 35)
        }
        const onUp = (event) => {
          const drag = dragRef.current
          if (drag === null) return
          if (event.button !== drag.eventButton && (event.buttons & drag.buttons) !== 0) return
          const point = mapPoint(event, true)
          if (point !== null) {
            if (point.x !== drag.startX || point.y !== drag.startY) drag.moved = true
            drag.x = point.x
            drag.y = point.y
          }
          drag.modifiers = mouseModifiers(event)
          releaseDrag(true)
        }
        const onBlur = () => { releaseDrag(true) }
        const onVisibility = () => { if (document.hidden) releaseDrag(true) }
        window.addEventListener('mousemove', onMove)
        window.addEventListener('mouseup', onUp)
        window.addEventListener('blur', onBlur)
        document.addEventListener('visibilitychange', onVisibility)
        return () => {
          window.removeEventListener('mousemove', onMove)
          window.removeEventListener('mouseup', onUp)
          window.removeEventListener('blur', onBlur)
          document.removeEventListener('visibilitychange', onVisibility)
          releaseDrag(true)
        }
      }, [targetKeyValue, mapPoint, flushDragMove, releaseDrag])

      useEffect(() => {
        aliveRef.current = true
        const controller = new AbortController()
        abortRef.current = controller
        const signal = controller.signal
        let timer = null

        const initial = async () => {
          const seq = requestSeqRef.current
          try {
            const result = await requestRef.current('state', {}, signal)
            if (signal.aborted || seq !== requestSeqRef.current) return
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
            } else setError(tRef.current('error.host'))
          } catch (_error) {
            if (signal.aborted || seq !== requestSeqRef.current) return
            let saved = null
            try { saved = JSON.parse(localStorage.getItem(STORAGE_PREFIX + sessionId) || 'null') } catch { saved = null }
            if (saved && (saved.mode === 'url' || saved.mode === 'file')) {
              setDraft(saved.mode === 'url' ? saved.url : '')
            }
            setError(tRef.current('error.host'))
          }
        }

        const tick = async () => {
          if (signal.aborted) return
          const seq = requestSeqRef.current
          try {
            const result = pendingOpenRef.current ? null : await requestRef.current('state', {}, signal)
            if (signal.aborted) return
            if (seq === requestSeqRef.current && result?.ok && result.value) {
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
                    // Never replay an open request just because the Host lost state.
                    clearLocal()
                    setError(tRef.current('health.disconnected'))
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
          if (!signal.aborted) timer = setTimeout(tick, POLL_MS)
        }

        initial().then(() => {
          if (signal.aborted) return
          loadFiles()
          timer = setTimeout(tick, POLL_MS)
        })
        return () => {
          aliveRef.current = false
          controller.abort()
          if (timer !== null) clearTimeout(timer)
        }
      }, [sessionId, applyServerState, openTarget, loadFiles, clearLocal])

      // Poll the shared browser's latest screencast frame while this panel is visible.
      useEffect(() => {
        if (!targetKeyValue) return undefined
        let stopped = false
        let timer = null
        const controller = new AbortController()
        // Keep one clock across target changes. The pop-out shares these same frames.
        const poll = framePoll.current
        const remaining = () => Math.ceil(1000 / poll.fps - (performance.now() - poll.started))
        const tick = async () => {
          if (stopped) return
          const popupOpen = popupRef.current !== null && !popupRef.current.closed
          if (popupRef.current !== null && popupRef.current.closed) popupRef.current = null
          if ((!visibleRef.current && !popupOpen) || poll.busy || pendingOpenRef.current) {
            timer = setTimeout(tick, 250)
            return
          }
          const wait = remaining()
          if (wait > 0) {
            timer = setTimeout(tick, wait)
            return
          }
          poll.busy = true
          poll.started = performance.now()
          const seq = requestSeqRef.current
          try {
            const result = await requestRef.current('frame', {
              since: frameSeqRef.current,
              activeTabId: view.activeTabId, frameEpoch: view.frameEpoch,
            }, controller.signal)
            if (stopped || view !== viewRef.current) return
            if (seq === requestSeqRef.current && result?.ok && result.value) {
              const value = result.value
              // Only state responses may advance the target. Discard the whole
              // response if the Host switched between our request and its reply.
              if ((value.frameEpoch !== undefined && value.frameEpoch !== view.frameEpoch) ||
                  (value.activeTabId !== undefined && value.activeTabId !== view.activeTabId)) return
              if (value.maxFps !== undefined) poll.fps = frameRate(value.maxFps)
              if (typeof value.health === 'string') setHealth(value.health)
              if (value.lastError !== undefined) setHealthError(value.lastError || '')
              if (typeof value.data === 'string' && value.data.length > 0) {
                const next = {
                  seq: Number(value.seq) || 0,
                  data: value.data,
                  mime: value.mime === 'image/png' ? 'image/png' : 'image/jpeg',
                  width: Number(value.width) || 1280,
                  height: Number(value.height) || 800,
                }
                frameSeqRef.current = next.seq
                frameRef.current = next
                setNoFrame(false)
                setFrame(next)
                postPopup({ type: 'frame', ...next, target: pageLabelRef.current })
              }
            }
          } catch (_error) {
            /* The next poll retries; the live page may still be starting. */
          } finally {
            poll.busy = false
            if (!stopped) timer = setTimeout(tick, Math.max(0, remaining()))
          }
        }
        timer = setTimeout(tick, 80)
        return () => {
          stopped = true
          controller.abort()
          if (timer !== null) clearTimeout(timer)
        }
      }, [sessionId, targetKeyValue, postPopup, view])

      // Pop-out live view channel: frames and state go to the viewer tab, and
      // its pointer/wheel/keyboard input comes back through the same RPC.
      useEffect(() => {
        const onMessage = (event) => {
          const win = popupRef.current
          if (!win || event.source !== win || event.origin !== window.location.origin) return
          const data = event.data
          if (!data || typeof data !== 'object') return
          if (data.type === 'viewer-ready') {
            postPopup({ type: 'heartbeat', open: !!targetRef.current, target: pageLabelRef.current })
            const current = frameRef.current
            if (current) {
              postPopup({
                type: 'frame',
                seq: current.seq,
                mime: current.mime,
                data: current.data,
                width: current.width,
                height: current.height,
                target: pageLabelRef.current,
              })
            }
            return
          }
          if (data.type === 'input' && data.serial === viewRef.current.serial && data.event && typeof data.event === 'object') {
            const input = data.event
            if (input.type === 'click' || input.type === 'pointerDown' || input.type === 'pointerMove' || input.type === 'pointerUp'
              || input.type === 'wheel' || input.type === 'key' || input.type === 'text') {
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
      }, [targetKeyValue, postPopup, health, noFrame, !!frame, loading, busy, pendingTarget])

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
      const [documentVisible, setDocumentVisible] = useState(() => !document.hidden)
      const visible = tabVisible && documentVisible
      visibleRef.current = visible

      // Report this panel as mounted/open while it is alive, and closed on unmount.
      // The Host treats a missing report after its TTL as not open, so a lost
      // unmount message cannot leave the panel reported open forever.
      useEffect(() => {
        const report = reportPanelRef.current
        const onVisibility = () => setDocumentVisible(!document.hidden)
        document.addEventListener('visibilitychange', onVisibility)
        const timer = setInterval(() => report?.(true, visibleRef.current), 15000)
        return () => {
          document.removeEventListener('visibilitychange', onVisibility)
          clearInterval(timer)
          report?.(false, false)
        }
      }, [sessionId])
      useEffect(() => { reportPanelRef.current?.(true, visible) }, [sessionId, visible])

      // An unchanged page can stay on one frame indefinitely. Only bound the
      // initial wait, never issue a navigation or input as a recovery attempt.
      const hasFrame = frame !== null
      useEffect(() => {
        if (!targetKeyValue || hasFrame || (!visible && !popupRef.current)) return
        const timer = setTimeout(() => {
          if (view === viewRef.current && !frameRef.current) setNoFrame(true)
        }, 10000)
        return () => clearTimeout(timer)
      }, [view, targetKeyValue, hasFrame, visible])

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
      const fileOptions = React.useMemo(() => {
        if (!expanded) return null
        const paths = shownFileValue && !items.includes(shownFileValue) ? [shownFileValue, ...items] : items
        return paths.map(file => h('option', { key: file, value: file }, file))
      }, [expanded, items, shownFileValue])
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

      const pending = busy || opening
      const displayedHealth = noFrame && health !== 'disconnected' ? 'stalled' : health
      const failure = ['stalled', 'disconnected', 'background-target'].includes(displayedHealth)
      const healthLabel = failure || displayedHealth === 'recovering' || displayedHealth === 'launching' || displayedHealth === 'navigating'
        ? t(`health.${displayedHealth}`) : loading || opening ? t('health.navigating') : !frame ? t('health.waiting-frame') : ''
      popupStatus.current = pending ? t('loading') : healthLabel
      const multiTabs = Array.isArray(tabs) && tabs.length > 1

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
            mime: current.mime,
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

      const onPickNewTab = async (event) => {
        const filePath = event.currentTarget.value
        if (!filePath) return
        event.currentTarget.value = ''
        setError('')
        // Reserve the tab during the gesture, before waiting for the Host's preview URL.
        let tab
        try { tab = window.open('about:blank', '_blank') } catch { /* blocked */ }
        if (!tab || tab.closed) {
          setError(t('popup.blocked'))
          return
        }
        const signal = abortRef.current?.signal
        const closeBlank = () => {
          try { if (!tab.closed && tab.location.href === 'about:blank') tab.close() } catch { /* already navigated */ }
        }
        try {
          tab.opener = null
          signal?.addEventListener('abort', closeBlank, { once: true })
          const result = await requestRef.current('previewFile', { filePath }, signal)
          if (signal?.aborted || tab.closed || tab.location.href !== 'about:blank') return
          if (!result?.ok || typeof result.value?.url !== 'string') throw new Error()
          const url = new URL(result.value.url, window.location.origin)
          if (url.origin !== window.location.origin || url.username || url.password ||
              !/^https?:$/.test(url.protocol) || !url.pathname.startsWith('/builtin-browser/preview/')) throw new Error()
          tab.location.replace(url.href)
        } catch {
          closeBlank()
          if (!signal?.aborted && aliveRef.current) setError(tRef.current('error.openFailed'))
        } finally {
          signal?.removeEventListener('abort', closeBlank)
        }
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

      const toggleLabel = t(expanded ? 'toolbar.less' : 'toolbar.more')
      const filePicker = (key, value, onChange) => h('label', null, t(key),
        h('select', {
          className: 'dsh-bb-select',
          'aria-label': t(key),
          title: t(key),
          value,
          onFocus: loadFiles,
          onMouseDown: loadFiles,
          onChange,
        },
        h('option', { value: '' }, placeholder),
        fileOptions))

      return h('div', { className: 'dsh-bb-root' },
        h('style', null, CSS),
        h('form', { className: 'dsh-bb-toolbar', onSubmit },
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
            className: 'dsh-bb-btn dsh-bb-toggle',
            title: toggleLabel,
            'aria-expanded': expanded,
            onClick: () => {
              setExpanded(!expanded)
              try { localStorage.setItem(TOOLBAR_KEY, String(!expanded)) } catch { /* storage unavailable */ }
            },
          }, toggleLabel)),
        multiTabs && h('div', { className: 'dsh-bb-toolbar dsh-bb-tabs' },
          h('select', {
            className: 'dsh-bb-select', value: activeTabId || '', disabled: pending,
            title: t('tabs.switch'), 'aria-label': t('tabs.switch'),
            onChange: event => actionRequest('tabs', { action: 'switch', tabId: event.currentTarget.value }),
          }, !activeTabId && h('option', { value: '', disabled: true }, t('tabs.switch')),
          tabs.map((tab, i) => h('option', { key: tab.id, value: tab.id },
            `${t('tabs.label')} ${i + 1}/${tabs.length} · ${tab.title || tab.url || tab.id}`))),
          confirmTab === view && h('button', { type: 'button', className: 'dsh-bb-btn', onClick: () => setConfirmTab(null) }, t('manager.closeAllCancel')),
          h('button', {
            type: 'button', className: 'dsh-bb-btn', title: t('tabs.close'),
            disabled: pending || !tabs.some(tab => tab.id === activeTabId),
            onClick: event => {
              if (event?.detail > 1 || view !== viewRef.current) return
              if (confirmTab === view) actionRequest('tabs', { action: 'close', tabId: activeTabId })
              else setConfirmTab(view)
            },
          }, confirmTab === view ? `${t('tabs.close')}?` : t('tabs.close'))),
        expanded && h('div', { className: 'dsh-bb-toolbar dsh-bb-more' },
          h('div', { className: 'dsh-bb-files' },
            filePicker('file.select', shownFileValue, onPickFile),
            filePicker('file.newTab', '', onPickNewTab)),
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
        target && failure ? h('div', { className: 'dsh-bb-health', role: 'status' }, healthLabel,
          h('span', { className: 'dsh-bb-health-actions' },
            h('button', { type: 'button', className: 'dsh-bb-btn', disabled: pending, onClick: () => actionRequest('tabs', { action: 'recover' }) }, t('health.recover')),
            h('button', { type: 'button', className: 'dsh-bb-btn', disabled: pending, onClick: () => doHistory('reload') }, t('health.reload'))),
          healthError ? h('small', null, ` ${healthError}`) : null) : null,
        target && frame && !healthLabel ? h('div', { className: 'dsh-bb-hint' }, t('live.hint')) : null,
        h('div', { className: 'dsh-bb-content' },
          target
            ? h('div', { ref: stageRef, className: 'dsh-bb-stage', tabIndex: -1 },
              frame
                ? h('img', {
                  ref: imgRef,
                  className: 'dsh-bb-frame',
                  src: `data:${frame.mime};base64,${frame.data}`,
                  alt: t('frame.title'),
                  draggable: false,
                  onMouseDown: healthLabel || pending ? undefined : beginDrag,
                  'aria-disabled': !!healthLabel || pending,
                  style: healthLabel || pending ? { opacity: 0.5, cursor: 'not-allowed' } : undefined,
                  onContextMenu: (event) => { event.preventDefault() },
                })
                : !failure && h('div', { className: 'dsh-bb-empty', role: 'status' }, healthLabel),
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
              healthLabel && frame && !failure ? h('div', { className: 'dsh-bb-loading' }, healthLabel) : null)
            : h('div', { className: 'dsh-bb-empty' }, opening ? t('health.navigating') : t('empty'))))
    }

    function ManagerPage(props) {
      const requestRef = useRef(props.request)
      requestRef.current = props.request
      const openSessionRef = useRef(props.openSession)
      openSessionRef.current = props.openSession
      const tRef = useRef(props.t)
      tRef.current = props.t

      const [items, setItems] = useState([])
      const [hasLoaded, setHasLoaded] = useState(false)
      const [loading, setLoading] = useState(true)
      const [refreshing, setRefreshing] = useState(false)
      const [error, setError] = useState('')
      const [actionError, setActionError] = useState('')
      const [rowErrors, setRowErrors] = useState({})
      const [closingIds, setClosingIds] = useState(() => new Set())
      const [confirmingAll, setConfirmingAll] = useState(false)
      const [closingAll, setClosingAll] = useState(null)

      const mountedRef = useRef(true)
      const requestSeqRef = useRef(0)
      const itemsRef = useRef(items)
      itemsRef.current = items
      const closingRef = useRef(new Set())

      const refresh = useCallback(async (manual) => {
        const seq = requestSeqRef.current + 1
        requestSeqRef.current = seq
        if (manual) setRefreshing(true)
        let result
        try {
          result = await requestRef.current('list', {})
        } catch (cause) {
          result = { ok: false, error: { message: cause && cause.message ? cause.message : String(cause) } }
        }
        // A slower, older response must never replace a newer one.
        if (!mountedRef.current || seq !== requestSeqRef.current) return
        if (result && result.ok && result.value) {
          const next = Array.isArray(result.value.items) ? result.value.items : []
          setItems(next)
          setHasLoaded(true)
          setError('')
          const keep = new Set(next.map(item => String(item.sessionId)))
          setRowErrors(prev => {
            const keys = Object.keys(prev)
            if (keys.every(key => keep.has(key))) return prev
            const copy = {}
            for (const key of keys) if (keep.has(key)) copy[key] = prev[key]
            return copy
          })
        } else {
          const message = result && result.error && typeof result.error.message === 'string'
            ? result.error.message
            : tRef.current('manager.error')
          setError(message)
        }
        setLoading(false)
        setRefreshing(false)
      }, [])

      useEffect(() => {
        mountedRef.current = true
        refresh(false)
        const timer = setInterval(() => { refresh(false) }, MANAGER_POLL_MS)
        return () => {
          mountedRef.current = false
          clearInterval(timer)
          requestSeqRef.current += 1
        }
      }, [refresh])

      useEffect(() => {
        if (confirmingAll && !items.some(item => item.running)) setConfirmingAll(false)
      }, [confirmingAll, items])

      const closeOne = useCallback(async (sessionId) => {
        if (closingRef.current.has(sessionId)) return
        closingRef.current.add(sessionId)
        setClosingIds(new Set(closingRef.current))
        setRowErrors(prev => {
          if (!(sessionId in prev)) return prev
          const next = Object.assign({}, prev)
          delete next[sessionId]
          return next
        })
        let message = ''
        try {
          const result = await requestRef.current('close', { sessionId })
          if (!result || !result.ok) {
            message = result && result.error && typeof result.error.message === 'string'
              ? result.error.message
              : tRef.current('manager.closeFailedGeneric')
          }
        } catch (cause) {
          message = cause && cause.message ? cause.message : String(cause)
        }
        closingRef.current.delete(sessionId)
        if (!mountedRef.current) return
        setClosingIds(new Set(closingRef.current))
        if (message.length > 0) {
          setRowErrors(prev => Object.assign({}, prev, { [sessionId]: message }))
        }
        await refresh(false)
      }, [refresh])

      const closeAllRunning = useCallback(async () => {
        const targets = itemsRef.current
          .filter(item => item.running)
          .map(item => String(item.sessionId))
        setConfirmingAll(false)
        if (targets.length === 0) return
        setActionError('')
        setRowErrors({})
        setClosingAll({ done: 0, total: targets.length })
        const failures = []
        for (let index = 0; index < targets.length; index += 1) {
          if (!mountedRef.current) return
          const sessionId = targets[index]
          setClosingAll({ done: index, total: targets.length })
          let message = ''
          try {
            const result = await requestRef.current('close', { sessionId })
            if (!result || !result.ok) {
              message = result && result.error && typeof result.error.message === 'string'
                ? result.error.message
                : tRef.current('manager.closeFailedGeneric')
            }
          } catch (cause) {
            message = cause && cause.message ? cause.message : String(cause)
          }
          if (message.length > 0) failures.push({ sessionId, message })
          if (mountedRef.current) setClosingAll({ done: index + 1, total: targets.length })
        }
        if (!mountedRef.current) return
        if (failures.length > 0) {
          const details = failures
            .map(failure => `${shortSessionId(failure.sessionId)}: ${failure.message}`)
            .join('; ')
          setActionError(tRef.current('manager.closeAllFailed', { count: failures.length, details }))
          setRowErrors(prev => {
            const next = Object.assign({}, prev)
            for (const failure of failures) next[failure.sessionId] = failure.message
            return next
          })
        }
        await refresh(false)
        if (!mountedRef.current) return
        setClosingAll(null)
      }, [refresh])

      const openSession = useCallback((sessionId) => {
        try {
          const opener = openSessionRef.current
          if (typeof opener === 'function') opener(sessionId)
        } catch (cause) {
          if (mountedRef.current) setActionError(tRef.current('manager.openFailed'))
        }
      }, [])

      const t = props.t
      const runningCount = items.reduce((count, item) => count + (item.running ? 1 : 0), 0)
      const total = items.length

      return h('div', { className: 'dsh-bbm-root' },
        h('style', null, MANAGER_CSS),
        h('div', { className: 'dsh-bbm-inner' },
          h('div', { className: 'dsh-bbm-header' },
            h('div', { className: 'dsh-bbm-heading' },
              h(BrowserIcon, { size: 20 }),
              h('div', { className: 'dsh-bbm-titles' },
                h('h1', { className: 'dsh-bbm-title' }, t('manager.title')),
                h('div', { className: 'dsh-bbm-count' }, t('manager.count', { running: runningCount, total })))),
            h('div', { className: 'dsh-bbm-toolbar' },
              h('button', {
                type: 'button',
                className: 'dsh-bbm-btn',
                disabled: refreshing,
                onClick: () => { refresh(true) },
              }, refreshing ? t('manager.refreshing') : t('manager.refresh')),
              h('button', {
                type: 'button',
                className: 'dsh-bbm-btn dsh-bbm-btn-danger',
                disabled: runningCount === 0 || closingAll !== null || confirmingAll,
                onClick: () => {
                  setActionError('')
                  setConfirmingAll(true)
                },
              }, t('manager.closeAll')))),
          error ? h('div', { className: 'dsh-bbm-error', role: 'alert' },
            h('span', null, error),
            h('button', {
              type: 'button',
              className: 'dsh-bbm-btn',
              disabled: refreshing,
              onClick: () => { refresh(true) },
            }, t('manager.retry'))) : null,
          actionError ? h('div', { className: 'dsh-bbm-error', role: 'alert' }, h('span', null, actionError)) : null,
          confirmingAll && runningCount > 0 ? h('div', {
            className: 'dsh-bbm-confirm',
            role: 'group',
            'aria-label': t('manager.closeAll'),
          },
          h('span', { className: 'dsh-bbm-confirm-text' }, t('manager.closeAllConfirm', { running: runningCount })),
          h('button', {
            type: 'button',
            className: 'dsh-bbm-btn dsh-bbm-btn-danger',
            disabled: closingAll !== null,
            onClick: () => { closeAllRunning() },
          }, t('manager.closeAllConfirmAction')),
          h('button', {
            type: 'button',
            className: 'dsh-bbm-btn',
            disabled: closingAll !== null,
            onClick: () => { setConfirmingAll(false) },
          }, t('manager.closeAllCancel'))) : null,
          closingAll !== null ? h('div', { className: 'dsh-bbm-progress', role: 'status' },
            t('manager.closeAllProgress', { done: closingAll.done, total: closingAll.total })) : null,
          (loading && !hasLoaded)
            ? h('div', { className: 'dsh-bbm-loading' }, t('manager.loading'))
            : (!hasLoaded && error)
              ? null
              : items.length === 0
                ? h('div', { className: 'dsh-bbm-empty' }, t('manager.empty'))
                : h('div', { className: 'dsh-bbm-list' }, items.map(item => {
                  const id = String(item.sessionId)
                  const closing = closingIds.has(id)
                  const busy = closing || closingAll !== null
                  const heading = item.pageTitle || item.target || item.currentUrl || t('manager.unknownPage')
                  const address = typeof item.currentUrl === 'string' ? item.currentUrl : ''
                  const sessionTitle = item.sessionTitle || shortSessionId(id)
                  const workspace = typeof item.workspace === 'string' && item.workspace.length > 0 ? item.workspace : ''
                  const lastActive = formatActivityTime(item.lastActiveAt)
                  const rowError = rowErrors[id]
                  const browserTone = item.running ? 'is-ok' : (item.hasPage ? 'is-warn' : '')
                  const agentTone = item.agentRunning ? 'is-active' : ''
                  const panelTone = item.panelOpen ? 'is-ok' : ''
                  return h('section', {
                    key: id,
                    className: `dsh-bbm-card${item.running ? ' is-running' : ''}`,
                  },
                  h('div', { className: 'dsh-bbm-card-top' },
                    h('div', { className: 'dsh-bbm-card-main' },
                      h('h2', { className: 'dsh-bbm-page-title' }, heading),
                      address.length > 0 && address !== heading
                        ? h('div', { className: 'dsh-bbm-url', title: address }, address)
                        : null,
                      h('div', { className: 'dsh-bbm-session' },
                        h('span', { className: 'dsh-bbm-session-name' }, t('manager.session', { name: sessionTitle })),
                        workspace.length > 0 ? h('span', null, t('manager.workspace', { name: workspace })) : null)),
                    h('div', { className: 'dsh-bbm-actions' },
                      h('button', {
                        type: 'button',
                        className: 'dsh-bbm-btn',
                        disabled: busy,
                        onClick: () => { openSession(id) },
                      }, t('manager.openSession')),
                      h('button', {
                        type: 'button',
                        className: 'dsh-bbm-btn dsh-bbm-btn-danger',
                        disabled: busy,
                        onClick: () => { closeOne(id) },
                      }, closing ? t('manager.closing') : t('manager.close')))),
                  h('div', { className: 'dsh-bbm-badges' },
                    h('span', { className: `dsh-bbm-badge ${browserTone}`.trim() },
                      item.running ? t('manager.status.running') : (item.hasPage ? t('manager.status.retained') : t('manager.status.stopped'))),
                    h('span', { className: `dsh-bbm-badge ${agentTone}`.trim() },
                      item.agentRunning ? t('manager.agent.running') : t('manager.agent.idle')),
                    h('span', { className: `dsh-bbm-badge ${panelTone}`.trim() },
                      item.panelOpen ? t('manager.panel.open') : t('manager.panel.closed'))),
                  lastActive.length > 0
                    ? h('div', { className: 'dsh-bbm-meta' }, t('manager.lastActive', { time: lastActive }))
                    : null,
                  closing ? h('div', { className: 'dsh-bbm-progress', role: 'status' }, t('manager.closing')) : null,
                  rowError
                    ? h('div', { className: 'dsh-bbm-row-error', role: 'alert' },
                      t('manager.closeFailed', { message: rowError }))
                    : null)
                }))))
    }

    return {
      inject: ['slots', 'locale', 'sidebarRight', 'sidebarRightTabs', 'connection', 'uiWorkspace'],
      apply(ctx) {
        const t = ctx.locale.bind(NS)
        ctx.effect(() => ctx.locale.register(NS, dictionaries), 'builtin-browser: dictionaries')

        ctx.effect(() => ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: MANAGER_ID,
          order: 30,
          label: () => t('manager.navLabel'),
          locale: NS,
        }, BrowserIcon)), 'builtin-browser: sidebar browser manager entry')

        ctx.effect(() => ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: MANAGER_ID,
          locale: NS,
          inject: () => ({
            t,
            request: (endpoint, payload, signal) => ctx.connection.rpc.call(
              CHANNEL, endpoint, payload || {}, signal),
            openSession: (sessionId) => ctx.uiWorkspace.openSession(sessionId),
          }),
        }, ManagerPage)), 'builtin-browser: browser manager page')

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

          // Serialize mount, visibility and unmount reports across remounts.
          const reports = new Map()
          const reportPanel = (sessionId, open, visible) => {
            const task = (reports.get(sessionId) || Promise.resolve())
              .then(() => ctx.connection.rpc.call(CHANNEL, 'panel', { sessionId, open, visible }))
              .catch(() => {})
            reports.set(sessionId, task)
            task.then(() => { if (reports.get(sessionId) === task) reports.delete(sessionId) })
          }
          const disposeBody = ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({
            name: 'sidebar.right.pane.tab',
            key: PACKAGE_NAME,
            locale: NS,
            inject: (sessionId) => ({
              request: (endpoint, payload, signal) => ctx.connection.rpc.call(
                CHANNEL, endpoint, { ...payload, sessionId }, signal),
              reportPanel: (open, visible) => reportPanel(sessionId, open, visible),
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
