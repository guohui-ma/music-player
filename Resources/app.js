(() => {
  const postNative = (payload) => {
    if (window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.bridge) {
      window.webkit.messageHandlers.bridge.postMessage(payload);
    }
  };

  // Generate crisp SVG data URLs for the initial showcase library so it works 100% offline
  function makeCoverSVG(title, subtitle, bg1, bg2, accent = '#ffffff') {
    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="0 0 320 320">
        <defs>
          <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="${bg1}"/>
            <stop offset="100%" stop-color="${bg2}"/>
          </linearGradient>
          <radialGradient id="r" cx="72%" cy="28%" r="65%">
            <stop offset="0%" stop-color="${accent}" stop-opacity="0.25"/>
            <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect width="320" height="320" fill="url(#g)"/>
        <rect width="320" height="320" fill="url(#r)"/>
        <circle cx="235" cy="85" r="76" fill="${accent}" fill-opacity="0.08"/>
        <text x="24" y="252" fill="#ffffff" fill-opacity="0.94" font-family="-apple-system, PingFang SC, sans-serif" font-size="26" font-weight="700">${escapeXml(title)}</text>
        <text x="24" y="282" fill="#ffffff" fill-opacity="0.68" font-family="-apple-system, sans-serif" font-size="14" font-weight="500">${escapeXml(subtitle)}</text>
      </svg>`;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.trim());
  }

  function escapeXml(s) {
    return String(s).replace(/[<>&'"]/g, (c) => ({
      '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;'
    }[c]));
  }

  function buildShowcaseLibrary() {
    const jayAlbums = [
      { id: 'jay-2000', title: '杰伦', year: '2000', songs: 10, size: '294 MB', colors: ['#2b2119', '#0f0c0a', '#e8b382'], showBadge: true, tracks: ['可爱女人', '完美主义', '星晴', '娘子', '斗牛', '黑色幽默', '伊斯坦堡', '印地安老斑鸠', '龙卷风', '反方向的钟'] },
      { id: 'jay-2001', title: '范特西', year: '2001', songs: 10, size: '312 MB', colors: ['#9b1b1b', '#260808', '#f59e0b'], tracks: ['爱在西元前', '爸我回来了', '简单爱', '忍者', '开不了口', '上海一九四三', '对不起', '威廉古堡', '双截棍', '安静'] },
      { id: 'jay-2002', title: '八度空间', year: '2002', songs: 10, size: '305 MB', colors: ['#263038', '#0e1317', '#fbbf24'], tracks: ['半兽人', '半岛铁盒', '暗号', '龙拳', '火车叨位去', '分裂', '爷爷泡的茶', '回到过去', '米兰的小铁匠', '最后的战役'] },
      { id: 'jay-2003', title: '叶惠美', year: '2003', songs: 11, size: '342 MB', colors: ['#1b3536', '#0b1416', '#facc15'], tracks: ['以父之名', '懦夫', '晴天', '三年二班', '东风破', '你听得到', '同一种调调', '她的睫毛', '爱情悬崖', '梯田', '双刀'] },
      { id: 'jay-2004', title: '七里香', year: '2004', songs: 10, size: '298 MB', colors: ['#3b4a2b', '#1c2414', '#d9f99d'], tracks: ['我的地盘', '七里香', '借口', '外婆', '将军', '搁浅', '乱舞春秋', '困兽之斗', '园游会', '止战之殇'] },
      { id: 'jay-2005', title: '11月的萧邦', year: '2005', songs: 12, size: '368 MB', colors: ['#5b4636', '#1e1612', '#fde68a'], selected: true, tracks: ['夜曲', '蓝色风暴', '发如雪', '黑色毛衣', '四面楚歌', '枫', '浪漫手机', '逆鳞', '麦芽糖', '珊瑚海', '飘移', '一路向北'] },
      { id: 'jay-2006', title: '依然范特西', year: '2006', songs: 10, size: '310 MB', colors: ['#2c2c34', '#101014', '#e5e7eb'], tracks: ['夜的第七章', '听妈妈的话', '千里之外', '本草纲目', '退后', '红模仿', '心雨', '白色风车', '迷迭香', '菊花台'] },
      { id: 'jay-2007', title: '我很忙', year: '2007', songs: 10, size: '286 MB', colors: ['#6c2838', '#1a0a10', '#f472b6'], tracks: ['牛仔很忙', '彩虹', '青花瓷', '阳光宅男', '蒲公英的约定', '无双', '我不配', '扯', '甜甜的', '最长的电影'] },
      { id: 'jay-2008', title: '魔杰座', year: '2008', songs: 11, size: '334 MB', colors: ['#4a2d1b', '#160d08', '#fb923c'], tracks: ['龙战骑士', '给我一首歌的时间', '蛇舞', '花海', '魔术先生', '说好的幸福呢', '兰亭序', '流浪诗人', '时光机', '乔克叔叔', '稻香'] }
    ];

    const alinAlbums = [
      { id: 'alin-2006', title: '失恋无罪', year: '2006', songs: 10, size: '264 MB', colors: ['#563d34', '#211714', '#f5d0fe'], tracks: ['失恋无罪', 'Ah Ha', '回家', '四季', '爱请问怎么走'] },
      { id: 'alin-2007', title: '爱 请问怎么走', year: '2007', songs: 3, size: '82 MB', colors: ['#7d6a58', '#3c3128', '#fef3c7'], tracks: ['爱请问怎么走', '荒唐', '换季'] },
      { id: 'alin-2008', title: '天生歌姬', year: '2008', songs: 10, size: '278 MB', colors: ['#3876a8', '#8ab8d8', '#ffffff'], tracks: ['做我自己', '爱归你', 'PS我爱你', '难得', '离开的时候'] },
      { id: 'alin-2009', title: '以前, 以后', year: '2009', songs: 11, size: '292 MB', colors: ['#43323a', '#1b1417', '#fda4af'], tracks: ['分手需要练习的', '以前以后', '快乐至上', '现在我很幸福', '开窍'] }
    ];

    const toAlbumObj = (artist, a) => ({
      id: a.id,
      title: a.title,
      artist,
      year: a.year,
      artworkDataUrl: makeCoverSVG(a.title, `${artist} · ${a.year}`, a.colors[0], a.colors[1], a.colors[2]),
      formatLine1: 'ALAC 16-bit /',
      formatLine2: '44.1 kHz',
      totalSizeLabel: a.size,
      totalSizeBytes: parseInt(a.size, 10) * 1024 * 1024,
      showBadge: !!a.showBadge,
      isDemo: true,
      tracks: a.tracks.map((t, idx) => ({
        id: `${a.id}-t${idx + 1}`,
        path: '',
        title: t,
        artist,
        album: a.title,
        year: a.year,
        trackNumber: idx + 1,
        duration: 228 + idx * 9,
        fileSizeBytes: 28 * 1024 * 1024,
        formatLabel: 'ALAC 16-bit /',
        sampleRateLabel: '44.1 kHz',
        isDemo: true
      }))
    });

    return {
      isDemo: true,
      folderPath: '',
      totalSongs: 993,
      totalSizeBytes: 22.6 * 1024 * 1024 * 1024,
      onIpodCount: 701,
      artists: [
        {
          name: '周杰伦',
          yearRange: '2000–2008',
          albums: jayAlbums.map((a) => toAlbumObj('周杰伦', a))
        },
        {
          name: 'A-Lin',
          yearRange: '2006–2009',
          albums: alinAlbums.map((a) => toAlbumObj('A-Lin', a))
        }
      ]
    };
  }

  // App State
  const state = {
    library: { folderPath: '', totalSongs: 0, totalSizeBytes: 0, artists: [] },
    sources: [],
    hasLoadedOnce: false,
    activeTab: 'library', // 'library' | 'songs' | 'ipod'
    songsSort: 'artist', // 'artist' | 'artist-album'
    lastAlbumCols: 5,
    selectedAlbumId: null,
    expandedAlbumId: null,
    filter: 'all', // 'all' | 'tosync' | 'onipod'
    searchQuery: '',
    toSyncAlbumIds: new Set(),
    onIpodAlbumIds: new Set(),
    currentTrack: null,
    currentAlbum: null,
    queue: [],
    queueIndex: -1,
    isPlaying: false,
    currentTime: 0,
    duration: 0,
    volume: 0.85,
    ipodScreenMode: 'summary', // 'summary' | 'playing'
    demoTimer: null,
    parsedLyrics: [],
    activeLyricIndex: -1,
    lyricsOverlayOpen: false,
    lastSyncTimestamp: 0,
    rafId: null,
    targetLyricScrollTop: null,
    lastRafTime: 0,
    manualScrollUntil: 0
  };

  // DOM Elements
  const libraryContent = document.getElementById('libraryContent');
  const searchInput = document.getElementById('searchInput');
  const onIpodCountEl = document.getElementById('onIpodCount');
  const libraryStatusDot = document.getElementById('libraryStatusDot');
  const libraryStatusLabel = document.getElementById('libraryStatusLabel');
  const currentFolderPathEl = document.getElementById('currentFolderPath');

  const ipodScreenTitle = document.getElementById('ipodScreenTitle');
  const ipodSummaryView = document.getElementById('ipodSummaryView');
  const ipodPlayingView = document.getElementById('ipodPlayingView');
  const ipodSongCount = document.getElementById('ipodSongCount');
  const ipodUsedLabel = document.getElementById('ipodUsedLabel');
  const ipodSyncStatus = document.getElementById('ipodSyncStatus');
  const ipodFreeLabel = document.getElementById('ipodFreeLabel');

  const ipodNpArt = document.getElementById('ipodNpArt');
  const ipodNpTitle = document.getElementById('ipodNpTitle');
  const ipodNpArtist = document.getElementById('ipodNpArtist');
  const ipodNpAlbum = document.getElementById('ipodNpAlbum');
  const ipodNpLyric = document.getElementById('ipodNpLyric');
  const ipodNpBarFill = document.getElementById('ipodNpBarFill');

  const npDock = document.getElementById('npDock');
  const npDockArt = document.getElementById('npDockArt');
  const npDockTitle = document.getElementById('npDockTitle');
  const npDockSub = document.getElementById('npDockSub');
  const npDockLyricPreview = document.getElementById('npDockLyricPreview');
  const npPlayBtn = document.getElementById('npPlayBtn');
  const npPrevBtn = document.getElementById('npPrevBtn');
  const npNextBtn = document.getElementById('npNextBtn');
  const npLyricsToggle = document.getElementById('npLyricsToggle');
  const npSpectrumCanvas = document.getElementById('npSpectrumCanvas');
  const npSpectrumCtx = npSpectrumCanvas ? npSpectrumCanvas.getContext('2d') : null;
  const SPECTRUM_BARS = 32;
  const spectrumHeights = new Array(SPECTRUM_BARS).fill(0);
  const spectrumTargets = new Array(SPECTRUM_BARS).fill(0);
  const spectrumPeaks = new Array(SPECTRUM_BARS).fill(0);
  const spectrumPeakHoldUntil = new Array(SPECTRUM_BARS).fill(0);
  const spectrumPeakVel = new Array(SPECTRUM_BARS).fill(0);

  const amLyricsOverlay = document.getElementById('amLyricsOverlay');
  const amLyricsBg = document.getElementById('amLyricsBg');
  const amCloseBtn = document.getElementById('amCloseBtn');
  const amCoverArt = document.getElementById('amCoverArt');
  const amTrackTitle = document.getElementById('amTrackTitle');
  const amTrackArtist = document.getElementById('amTrackArtist');
  const amTrackBadge = document.getElementById('amTrackBadge');
  const amProgressWrap = document.getElementById('amProgressWrap');
  const amProgressFill = document.getElementById('amProgressFill');
  const amTimeElapsed = document.getElementById('amTimeElapsed');
  const amTimeRemaining = document.getElementById('amTimeRemaining');
  const amPrevBtn = document.getElementById('amPrevBtn');
  const amPlayBtn = document.getElementById('amPlayBtn');
  const amNextBtn = document.getElementById('amNextBtn');
  const amLyricsScroll = document.getElementById('amLyricsScroll');
  const ipodTimeElapsed = document.getElementById('ipodTimeElapsed');
  const ipodTimeRemaining = document.getElementById('ipodTimeRemaining');
  const ipodProgressWrap = document.getElementById('ipodProgressWrap');

  const ipodVolumeOverlay = document.getElementById('ipodVolumeOverlay');
  const ipodVolFill = document.getElementById('ipodVolFill');
  const storageBarFill = document.getElementById('storageBarFill');
  const storageBarWrap = document.getElementById('storageBarWrap');
  const syncLine1 = document.getElementById('syncLine1');
  const syncLine2 = document.getElementById('syncLine2');
  const syncActionBtn = document.getElementById('syncActionBtn');

  const settingsPopover = document.getElementById('settingsPopover');
  const sourcesListEl = document.getElementById('sourcesList');
  const toggleSmbFormBtn = document.getElementById('toggleSmbFormBtn');
  const smbForm = document.getElementById('smbForm');
  const smbUrlInput = document.getElementById('smbUrlInput');
  const smbUserInput = document.getElementById('smbUserInput');
  const smbPassInput = document.getElementById('smbPassInput');
  const smbSubpathInput = document.getElementById('smbSubpathInput');
  const smbStatusMsg = document.getElementById('smbStatusMsg');
  const connectSmbBtn = document.getElementById('connectSmbBtn');
  const volumeSlider = document.getElementById('volumeSlider');
  const scanProgressPill = document.getElementById('scanProgressPill');
  const scanProgressText = document.getElementById('scanProgressText');
  const scanProgressFill = document.getElementById('scanProgressFill');
  const toastEl = document.getElementById('toast');

  let volumeToastTimer = null;
  let toastTimer = null;

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 2600);
  }

  function formatDuration(sec) {
    if (!sec || !isFinite(sec)) return '0:00';
    const s = Math.floor(sec);
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${m}:${r < 10 ? '0' : ''}${r}`;
  }

  function formatGB(bytes) {
    return (bytes / (1024 * 1024 * 1024)).toFixed(1);
  }

  function getAlbumGridCols() {
    const paneW = libraryContent.clientWidth || Math.max(600, window.innerWidth - 348);
    const availW = Math.max(360, paneW - 70); // 46px left + 24px right padding
    const idealCardW = 146;
    const gap = 18;
    return Math.max(3, Math.floor((availW + gap) / (idealCardW + gap)));
  }

  function renderLibrary(animateDrawer = false) {
    if (!state.hasLoadedOnce) {
      libraryContent.innerHTML = '';
      return;
    }

    const query = state.searchQuery.trim().toLowerCase();
    const artists = state.library.artists || [];
    let html = '';

    if (artists.length === 0) {
      libraryContent.innerHTML = `
        <div class="welcome-empty">
          <div class="welcome-title">No Local Music Loaded</div>
          <div class="welcome-sub">Drag and drop a music folder here, or choose a folder containing your FLAC, ALAC, MP3, or M4A files.</div>
          <button class="welcome-btn" id="welcomeOpenBtn">Choose Music Folder…</button>
        </div>
      `;
      const btn = document.getElementById('welcomeOpenBtn');
      if (btn) btn.addEventListener('click', () => postNative({ action: 'openFolder' }));
      return;
    }

    if (state.activeTab === 'songs') {
      libraryContent.classList.add('songs-mode');
      renderSongsView();
      return;
    }
    libraryContent.classList.remove('songs-mode');

    const cols = getAlbumGridCols();
    state.lastAlbumCols = cols;
    libraryContent.style.setProperty('--album-cols', String(cols));

    const renderAlbumCardHtml = (album) => {
      const isSelected = album.id === state.selectedAlbumId;
      const isPlayingAlbum = state.currentAlbum && state.currentAlbum.id === album.id && state.isPlaying;
      const isToSync = state.toSyncAlbumIds.has(album.id);
      const dotClass = isPlayingAlbum ? 'playing' : (isToSync ? 'tosync' : '');
      const coverSrc = album.artworkDataUrl || makeCoverSVG(album.title, album.artist, '#33363f', '#181a1f');
      const yearText = album.year ? `${album.year} · ` : '';
      const songWord = album.tracks.length === 1 ? 'song' : 'songs';

      return `
        <article class="album-card ${isSelected ? 'selected' : ''}" data-album-id="${escapeAttr(album.id)}">
          <div class="album-cover-wrap">
            <img class="album-cover-img" src="${coverSrc}" alt="${escapeAttr(album.title)}" loading="lazy" decoding="async" />
            <div class="album-format-overlay">
              <div>${escapeHtml(album.formatLine1)}</div>
              <div>${escapeHtml(album.formatLine2)}</div>
              <div>${escapeHtml(album.totalSizeLabel)}</div>
            </div>
          </div>
          <div class="album-info">
            <div class="album-title">${escapeHtml(album.title)}</div>
            <div class="album-subrow">
              <span>${escapeHtml(yearText + album.tracks.length + ' ' + songWord)}</span>
              <span class="album-sync-dot ${dotClass}"></span>
            </div>
          </div>
        </article>
      `;
    };

    const visibleGroups = [];
    let visibleAlbumsCount = 0;

    artists.forEach((artist) => {
      const filteredAlbums = artist.albums.filter((album) => {
        if (state.filter === 'tosync' && !state.toSyncAlbumIds.has(album.id)) return false;
        if (state.filter === 'onipod' && !state.onIpodAlbumIds.has(album.id)) return false;

        if (!query) return true;
        if (artist.name.toLowerCase().includes(query)) return true;
        if (album.title.toLowerCase().includes(query)) return true;
        return album.tracks.some((t) => t.title.toLowerCase().includes(query));
      });

      if (filteredAlbums.length === 0) return;
      visibleAlbumsCount += filteredAlbums.length;
      visibleGroups.push({
        name: artist.name,
        yearRange: artist.yearRange,
        albums: filteredAlbums
      });
    });

    const TAIL_THRESHOLD = 4;
    const majorGroups = visibleGroups.filter((g) => g.albums.length >= TAIL_THRESHOLD);
    const tailGroups = visibleGroups
      .filter((g) => g.albums.length < TAIL_THRESHOLD)
      .sort((a, b) => b.albums.length - a.albums.length || a.name.localeCompare(b.name, 'zh-Hans-CN'));

    // 1. Render major artists (>= 4 albums)
    majorGroups.forEach((artist) => {
      const filteredAlbums = artist.albums;
      const metaParts = [];
      if (artist.yearRange) metaParts.push(artist.yearRange);
      metaParts.push(`${filteredAlbums.length} ${filteredAlbums.length === 1 ? 'album' : 'albums'}`);

      html += `
        <section class="artist-section">
          <div class="artist-header">
            <h2 class="artist-name">${escapeHtml(artist.name)}</h2>
            <span class="artist-meta">${escapeHtml(metaParts.join(' · '))}</span>
          </div>
          <div class="album-rows">
      `;

      const totalRows = Math.ceil(filteredAlbums.length / cols);
      for (let r = 0; r < totalRows; r++) {
        const rowAlbums = filteredAlbums.slice(r * cols, (r + 1) * cols);
        const isLastRow = r === totalRows - 1;
        let expandedInRow = null;

        html += `<div class="album-row" data-last-row="${isLastRow ? 'true' : 'false'}">`;
        rowAlbums.forEach((album) => {
          if (album.id === state.expandedAlbumId) expandedInRow = album;
          html += renderAlbumCardHtml(album);
        });
        html += `</div>`;

        if (expandedInRow) {
          html += renderAlbumDrawer(expandedInRow, isLastRow);
        }
      }

      html += `
          </div>
        </section>
      `;
    });

    // 2. Bin-pack tail artists (< 4 albums) into shared rows so each row is filled cleanly
    if (tailGroups.length > 0) {
      const packedRows = [];
      tailGroups.forEach((group) => {
        const need = Math.min(cols, group.albums.length);
        let placed = false;
        for (const row of packedRows) {
          if (row.used + need <= cols) {
            row.groups.push(group);
            row.used += need;
            placed = true;
            break;
          }
        }
        if (!placed) {
          packedRows.push({ used: need, groups: [group] });
        }
      });

      html += `<section class="packed-tail-section">`;
      packedRows.forEach((row, rIdx) => {
        const isLastRow = rIdx === packedRows.length - 1;
        let expandedInRow = null;

        html += `<div class="packed-artist-row" data-last-row="${isLastRow ? 'true' : 'false'}">`;
        row.groups.forEach((group) => {
          const span = Math.min(cols, group.albums.length);
          const countLabel = `${group.albums.length} ${group.albums.length === 1 ? 'album' : 'albums'}`;
          const metaLabel = (span >= 2 && group.yearRange) ? `${group.yearRange} · ${countLabel}` : countLabel;

          html += `
            <div class="packed-artist-group" style="grid-column: span ${span}">
              <div class="packed-artist-header">
                <h3 class="packed-artist-name" title="${escapeAttr(group.name)}">${escapeHtml(group.name)}</h3>
                <span class="packed-artist-meta">${escapeHtml(metaLabel)}</span>
              </div>
              <div class="packed-artist-albums" style="grid-template-columns: repeat(${span}, minmax(0, 1fr))">
          `;
          group.albums.forEach((album) => {
            if (album.id === state.expandedAlbumId) expandedInRow = album;
            html += renderAlbumCardHtml(album);
          });
          html += `
              </div>
            </div>
          `;
        });
        html += `</div>`;

        if (expandedInRow) {
          html += renderAlbumDrawer(expandedInRow, isLastRow);
        }
      });
      html += `</section>`;
    }

    if (visibleAlbumsCount === 0) {
      html = `<div class="empty-state">No matching albums or tracks found. Try another search or click ↑ to open a local music folder.</div>`;
    }

    libraryContent.innerHTML = html;

    // Bind card events
    const openDrawerElement = (wrap, animate) => {
      const inner = wrap.querySelector('.album-drawer-inner');
      const targetH = inner ? inner.scrollHeight : 280;
      if (animate) {
        wrap.style.height = '0px';
        wrap.offsetHeight; // force layout
        requestAnimationFrame(() => {
          wrap.style.height = `${targetH}px`;
          wrap.classList.add('open');
          setTimeout(() => {
            wrap.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }, 140);
        });
      } else {
        wrap.style.height = `${targetH}px`;
        wrap.classList.add('open');
      }
    };

    const closeDrawerElement = (wrap) => {
      const currentH = wrap.getBoundingClientRect().height;
      wrap.style.height = `${currentH}px`;
      wrap.offsetHeight; // force layout
      let removed = false;
      const cleanup = () => {
        if (removed) return;
        removed = true;
        if (wrap.parentNode) wrap.remove();
      };
      wrap.addEventListener('transitionend', (e) => {
        if (e.target === wrap && e.propertyName === 'height') cleanup();
      });
      setTimeout(cleanup, 440);
      requestAnimationFrame(() => {
        wrap.style.height = '0px';
        wrap.classList.remove('open');
      });
    };

    const drawerWrap = document.getElementById('albumDrawerWrap');
    if (drawerWrap) {
      bindDrawerEvents(drawerWrap);
      openDrawerElement(drawerWrap, animateDrawer);
    }

    libraryContent.querySelectorAll('.album-card').forEach((card) => {
      card.addEventListener('click', () => {
        const albumId = card.getAttribute('data-album-id');
        state.selectedAlbumId = albumId;
        libraryContent.querySelectorAll('.album-card').forEach((c) => {
          c.classList.toggle('selected', c.getAttribute('data-album-id') === albumId);
        });

        const existingWrap = document.getElementById('albumDrawerWrap');
        if (state.expandedAlbumId === albumId) {
          state.expandedAlbumId = null;
          if (existingWrap) closeDrawerElement(existingWrap);
          return;
        }

        if (existingWrap) existingWrap.remove();
        state.expandedAlbumId = albumId;
        const album = findAlbumById(albumId);
        const row = card.closest('.album-row, .packed-artist-row');
        if (!album || !row) return;

        const isLastRow = row.dataset.lastRow === 'true';
        const temp = document.createElement('div');
        temp.innerHTML = renderAlbumDrawer(album, isLastRow).trim();
        const newWrap = temp.firstElementChild;
        row.insertAdjacentElement('afterend', newWrap);
        bindDrawerEvents(newWrap);
        openDrawerElement(newWrap, true);
      });

      card.addEventListener('dblclick', (e) => {
        e.stopPropagation();
        const albumId = card.getAttribute('data-album-id');
        const album = findAlbumById(albumId);
        if (album && album.tracks.length > 0) {
          state.selectedAlbumId = albumId;
          playAlbumAt(album, 0);
        }
      });
    });
  }

  function bindDrawerEvents(container) {
    const playAlbumBtn = container.querySelector('[data-action="play-album"]');
    if (playAlbumBtn) {
      playAlbumBtn.addEventListener('click', () => {
        const album = findAlbumById(state.expandedAlbumId);
        if (album && album.tracks.length > 0) playAlbumAt(album, 0);
      });
    }

    const toggleSyncBtn = container.querySelector('[data-action="toggle-sync"]');
    if (toggleSyncBtn) {
      toggleSyncBtn.addEventListener('click', () => {
        const id = state.expandedAlbumId;
        if (!id) return;
        if (state.toSyncAlbumIds.has(id)) {
          state.toSyncAlbumIds.delete(id);
          toggleSyncBtn.textContent = '+ To Sync';
        } else {
          state.toSyncAlbumIds.add(id);
          toggleSyncBtn.textContent = '✓ Queued to Sync';
        }
        updateIpodPanel();
      });
    }

    container.querySelectorAll('.track-row').forEach((row) => {
      row.addEventListener('click', () => {
        const trackIdx = parseInt(row.getAttribute('data-track-index'), 10);
        const album = findAlbumById(state.expandedAlbumId);
        if (album && album.tracks[trackIdx]) {
          playAlbumAt(album, trackIdx);
        }
      });
    });
  }

  function renderAlbumDrawer(album, isLastRow = false) {
    if (!album) return '';
    const coverSrc = album.artworkDataUrl || makeCoverSVG(album.title, album.artist, '#33363f', '#181a1f');
    const isToSync = state.toSyncAlbumIds.has(album.id);

    const tracksHtml = album.tracks.map((t, i) => {
      const isCurrent = state.currentTrack && state.currentTrack.id === t.id;
      const numLabel = isCurrent && state.isPlaying ? '▶' : (t.trackNumber || i + 1);
      return `
        <div class="track-row ${isCurrent ? 'playing' : ''}" data-track-index="${i}">
          <span class="track-num">${numLabel}</span>
          <span class="track-title">${escapeHtml(t.title)}</span>
          <span class="track-format">${escapeHtml((t.formatLabel + ' ' + t.sampleRateLabel).replace(' /', ''))}</span>
          <span class="track-duration">${formatDuration(t.duration)}</span>
        </div>
      `;
    }).join('');

    return `
      <div class="album-drawer-wrap ${isLastRow ? 'after-last-row' : ''}" id="albumDrawerWrap">
        <div class="album-drawer-inner">
          <div class="album-drawer">
            <div class="drawer-top">
              <div class="drawer-meta">
                <img class="drawer-thumb" src="${coverSrc}" alt="" />
                <div>
                  <div class="drawer-title">${escapeHtml(album.title)}</div>
                  <div class="drawer-sub">${escapeHtml(album.artist)} ${album.year ? '· ' + album.year : ''} · ${album.tracks.length} songs · ${escapeHtml(album.totalSizeLabel)}</div>
                </div>
              </div>
              <div class="drawer-actions">
                <button class="drawer-btn secondary" data-action="toggle-sync">${isToSync ? '✓ Queued to Sync' : '+ To Sync'}</button>
                <button class="drawer-btn primary" data-action="play-album">▶ Play Album</button>
              </div>
            </div>
            <div class="track-list">${tracksHtml}</div>
          </div>
        </div>
      </div>
    `;
  }

  function getFlattenedSongs() {
    const query = state.searchQuery.trim().toLowerCase();
    const items = [];

    (state.library.artists || []).forEach((artist) => {
      artist.albums.forEach((album) => {
        if (state.filter === 'tosync' && !state.toSyncAlbumIds.has(album.id)) return;
        if (state.filter === 'onipod' && !state.onIpodAlbumIds.has(album.id)) return;

        album.tracks.forEach((track) => {
          if (query) {
            const hay = `${track.title} ${track.artist} ${track.album}`.toLowerCase();
            if (!hay.includes(query)) return;
          }
          items.push({ track, album });
        });
      });
    });

    const cmpStr = (a, b) => String(a || '').localeCompare(String(b || ''), 'zh-Hans-CN', { numeric: true });

    items.sort((a, b) => {
      const artistDiff = cmpStr(a.track.artist, b.track.artist);
      if (artistDiff !== 0) return artistDiff;

      if (state.songsSort === 'artist-album') {
        const yearA = a.album.year || '';
        const yearB = b.album.year || '';
        if (yearA !== yearB) {
          if (!yearA) return 1;
          if (!yearB) return -1;
          return yearA.localeCompare(yearB);
        }
        const albumDiff = cmpStr(a.track.album, b.track.album);
        if (albumDiff !== 0) return albumDiff;
        if (a.track.trackNumber !== b.track.trackNumber) {
          return (a.track.trackNumber || 0) - (b.track.trackNumber || 0);
        }
      }

      return cmpStr(a.track.title, b.track.title);
    });

    return items;
  }

  const SONG_ROW_HEIGHT = 50;
  let activeVirtualSongs = [];
  let virtualLastStart = -1;
  let virtualLastEnd = -1;

  function renderSongsView() {
    const items = getFlattenedSongs();
    activeVirtualSongs = items;
    virtualLastStart = -1;
    virtualLastEnd = -1;
    const countLabel = `${items.length} ${items.length === 1 ? 'song' : 'songs'}`;

    const bodyInner = items.length === 0
      ? `<div class="empty-state">No matching songs found.</div>`
      : `<div class="songs-virtual-spacer" style="height: ${items.length * SONG_ROW_HEIGHT}px">
           <div class="songs-virtual-window" id="songsVirtualWindow"></div>
         </div>`;

    libraryContent.innerHTML = `
      <section class="songs-view">
        <div class="songs-header">
          <div class="songs-title-wrap">
            <h2 class="songs-title">Songs</h2>
            <span class="songs-count">${escapeHtml(countLabel)}</span>
          </div>
          <div class="songs-sort-bar">
            <span class="songs-sort-label">Sort by</span>
            <div class="songs-sort-pills">
              <button class="songs-sort-pill ${state.songsSort === 'artist' ? 'active' : ''}" data-sort="artist">歌手</button>
              <button class="songs-sort-pill ${state.songsSort === 'artist-album' ? 'active' : ''}" data-sort="artist-album">歌手 / 专辑</button>
            </div>
          </div>
        </div>
        <div class="songs-table">
          <div class="songs-table-head">
            <span style="text-align:center">#</span>
            <span>Title</span>
            <span>Artist</span>
            <span>Album</span>
            <span>Format</span>
            <span style="text-align:right">Time</span>
          </div>
          <div class="songs-table-body" id="songsScrollContainer">
            ${bodyInner}
          </div>
        </div>
      </section>
    `;

    libraryContent.querySelectorAll('.songs-sort-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextSort = btn.getAttribute('data-sort');
        if (nextSort && nextSort !== state.songsSort) {
          state.songsSort = nextSort;
          renderSongsView();
        }
      });
    });

    const scrollBox = document.getElementById('songsScrollContainer');
    const winEl = document.getElementById('songsVirtualWindow');
    if (!scrollBox || !winEl || items.length === 0) return;

    const paintVisibleRows = () => {
      const scrollTop = scrollBox.scrollTop;
      const viewH = scrollBox.clientHeight || 560;
      const overscan = 8;
      const start = Math.max(0, Math.floor(scrollTop / SONG_ROW_HEIGHT) - overscan);
      const end = Math.min(items.length, Math.ceil((scrollTop + viewH) / SONG_ROW_HEIGHT) + overscan);

      if (start === virtualLastStart && end === virtualLastEnd) return;
      virtualLastStart = start;
      virtualLastEnd = end;

      const playingId = state.currentTrack?.id || null;
      let html = '';
      for (let idx = start; idx < end; idx++) {
        const { track, album } = items[idx];
        const isCurrent = playingId && track.id === playingId;
        const idxLabel = (isCurrent && state.isPlaying) ? '▶' : (idx + 1);
        const coverSrc = track.artworkDataUrl || album.artworkDataUrl || makeCoverSVG(album.title, track.artist, '#33363f', '#181a1f');
        const fmt = `${track.formatLabel} ${track.sampleRateLabel}`.replace(' /', '');
        html += `
          <div class="song-row ${isCurrent ? 'playing' : ''}" data-song-index="${idx}" data-track-id="${escapeAttr(track.id)}">
            <span class="song-idx">${idxLabel}</span>
            <div class="song-main">
              <img class="song-thumb" src="${coverSrc}" alt="" decoding="async" />
              <span class="song-name">${escapeHtml(track.title)}</span>
            </div>
            <span class="song-artist">${escapeHtml(track.artist)}</span>
            <span class="song-album">${escapeHtml(track.album)}</span>
            <span class="song-format">${escapeHtml(fmt)}</span>
            <span class="song-dur">${formatDuration(track.duration)}</span>
          </div>
        `;
      }
      winEl.style.transform = `translateY(${start * SONG_ROW_HEIGHT}px)`;
      winEl.innerHTML = html;
    };

    let scrollRaf = null;
    scrollBox.addEventListener('scroll', () => {
      if (scrollRaf) return;
      scrollRaf = requestAnimationFrame(() => {
        scrollRaf = null;
        paintVisibleRows();
      });
    }, { passive: true });

    winEl.addEventListener('click', (e) => {
      const row = e.target.closest('.song-row');
      if (!row) return;
      const idx = parseInt(row.getAttribute('data-song-index'), 10);
      if (activeVirtualSongs[idx]) {
        playQueueAt(activeVirtualSongs, idx);
      }
    });

    paintVisibleRows();
  }

  function findAlbumById(albumId) {
    for (const artist of state.library.artists) {
      const found = artist.albums.find((a) => a.id === albumId);
      if (found) return found;
    }
    return null;
  }

  function parseLrcLyrics(raw) {
    if (!raw) return [];
    const lines = raw.split(/\r?\n/);
    const parsed = [];
    const lineTagRegex = /\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/g;
    const wordTagRegex = /<(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?>([^<]*)/g;

    const toSeconds = (m, s, msStr = '0') =>
      parseInt(m, 10) * 60 + parseInt(s, 10) + parseInt(msStr.padEnd(3, '0').slice(0, 3), 10) / 1000;

    for (const line of lines) {
      let match;
      const times = [];
      lineTagRegex.lastIndex = 0;
      while ((match = lineTagRegex.exec(line)) !== null) {
        times.push(toSeconds(match[1], match[2], match[3]));
      }
      const body = line.replace(lineTagRegex, '').trim();
      if (!body) continue;

      // Check for enhanced word-by-word <mm:ss.xx> tags
      const words = [];
      wordTagRegex.lastIndex = 0;
      let wMatch;
      while ((wMatch = wordTagRegex.exec(body)) !== null) {
        const wt = toSeconds(wMatch[1], wMatch[2], wMatch[3]);
        const chars = Array.from(wMatch[4]);
        chars.forEach((ch) => words.push({ time: wt, char: ch }));
      }

      const plainText = body.replace(/<\d{1,2}:\d{2}(?:\.\d{1,3})?>/g, '').trim();
      if (times.length > 0) {
        times.forEach((t) => {
          parsed.push({
            time: t,
            endTime: t + 3.5,
            text: plainText,
            hasWordTiming: words.length > 0,
            chars: words.length > 0 ? words : null
          });
        });
      } else if (!/^\[(ti|ar|al|by|offset):/i.test(line)) {
        parsed.push({ time: null, endTime: null, text: plainText, hasWordTiming: false, chars: null });
      }
    }

    if (parsed.some((p) => p.time !== null)) {
      parsed.sort((a, b) => (a.time ?? 0) - (b.time ?? 0));
      for (let i = 0; i < parsed.length; i++) {
        const cur = parsed[i];
        if (cur.time === null) continue;
        const next = parsed[i + 1];
        const nextTime = (next && next.time !== null) ? next.time : cur.time + 4.0;
        cur.endTime = nextTime;
      }
    }
    return parsed;
  }

  function renderLyricsDrawer() {
    if (!state.currentTrack) return;
    if (!state.parsedLyrics.length) {
      amLyricsScroll.innerHTML = '<div class="am-empty">暂无内嵌歌词</div>';
      ipodNpLyric.textContent = '';
      npDockLyricPreview.textContent = '暂无内嵌歌词';
      return;
    }

    amLyricsScroll.innerHTML = state.parsedLyrics.map((item, idx) => {
      if (item.hasWordTiming && item.chars) {
        const charSpans = item.chars
          .map((c) => `<span class="am-char">${escapeHtml(c.char)}</span>`)
          .join('');
        return `<div class="am-line word-sync" data-lyric-idx="${idx}">${charSpans}</div>`;
      }
      return `<div class="am-line" data-lyric-idx="${idx}">${escapeHtml(item.text)}</div>`;
    }).join('');

    amLyricsScroll.querySelectorAll('.am-line').forEach((el) => {
      el.addEventListener('click', () => {
        const idx = parseInt(el.getAttribute('data-lyric-idx'), 10);
        const item = state.parsedLyrics[idx];
        if (item && item.time !== null) {
          state.manualScrollUntil = 0;
          seekTo(item.time);
        }
      });
    });
  }

  function syncActiveLyric(currentTime) {
    if (!state.parsedLyrics.length) return;
    if (state.parsedLyrics[0].time === null) return;

    let activeIdx = -1;
    for (let i = 0; i < state.parsedLyrics.length; i++) {
      if (state.parsedLyrics[i].time <= currentTime + 0.03) {
        activeIdx = i;
      } else {
        break;
      }
    }

    const lines = amLyricsScroll.querySelectorAll('.am-line');

    if (activeIdx !== state.activeLyricIndex) {
      state.activeLyricIndex = activeIdx;
      const activeText = activeIdx >= 0 ? state.parsedLyrics[activeIdx].text : '';
      ipodNpLyric.textContent = activeText;
      npDockLyricPreview.textContent = activeText || (state.currentTrack?.title || '');

      lines.forEach((el, idx) => {
        const dist = Math.abs(idx - activeIdx);
        el.classList.toggle('active', idx === activeIdx);
        el.classList.toggle('near', dist === 1);
        el.classList.toggle('far', dist >= 3);
        if (idx !== activeIdx && el.classList.contains('word-sync')) {
          el.querySelectorAll('.am-char').forEach((ch) => {
            ch.style.backgroundPosition = '100% 0%';
            ch.style.transform = 'translateY(0px)';
          });
        }
      });

      if (activeIdx >= 0 && lines[activeIdx] && state.lyricsOverlayOpen) {
        const lineEl = lines[activeIdx];
        const containerH = amLyricsScroll.clientHeight;
        state.targetLyricScrollTop = Math.max(
          0,
          lineEl.offsetTop - containerH * 0.42 + lineEl.offsetHeight * 0.5
        );
      }
    }

    // Word-by-word sweep ONLY when the lyrics actually contain per-word timestamps
    if (activeIdx >= 0 && lines[activeIdx]) {
      const lineData = state.parsedLyrics[activeIdx];
      if (lineData.hasWordTiming && lineData.chars) {
        const charEls = lines[activeIdx].querySelectorAll('.am-char');
        for (let c = 0; c < charEls.length; c++) {
          const charTime = lineData.chars[c]?.time ?? lineData.time;
          const nextCharTime = lineData.chars[c + 1]?.time ?? lineData.endTime;
          const dur = Math.max(0.1, nextCharTime - charTime);
          const p = Math.max(0, Math.min(1, (currentTime - charTime) / dur));
          const el = charEls[c];
          el.style.backgroundPosition = `${((1 - p) * 100).toFixed(2)}% 0%`;
          el.style.transform = `translateY(${(-1.6 * Math.sin(p * Math.PI)).toFixed(2)}px)`;
        }
      }
    }
  }

  function renderSpectrumFrame(now, dt) {
    if (!npSpectrumCanvas || !npSpectrumCtx || npDock.classList.contains('hidden')) return false;
    const dpr = window.devicePixelRatio || 2;
    const cssW = 224;
    const cssH = 28;
    if (npSpectrumCanvas.width !== cssW * dpr || npSpectrumCanvas.height !== cssH * dpr) {
      npSpectrumCanvas.width = cssW * dpr;
      npSpectrumCanvas.height = cssH * dpr;
    }

    const ctx = npSpectrumCtx;
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, cssW, cssH);

    const gap = 1.8;
    const barW = (cssW - (SPECTRUM_BARS - 1) * gap) / SPECTRUM_BARS;
    const baselineY = cssH - 1.5;
    const maxH = cssH - 4;
    const capH = 1.6;

    // Classic TTPlayer vertical luminous cyan -> vivid azure -> cobalt-indigo gradient
    const barGrad = ctx.createLinearGradient(0, baselineY, 0, 1);
    barGrad.addColorStop(0.0, '#6be6ff');
    barGrad.addColorStop(0.42, '#3ba7ff');
    barGrad.addColorStop(0.78, '#4668f0');
    barGrad.addColorStop(1.0, '#6c5ce7');

    // Subtle baseline glow
    ctx.fillStyle = 'rgba(107, 230, 255, 0.22)';
    ctx.fillRect(0, baselineY + 0.5, cssW, 1);

    let anyMoving = false;
    for (let i = 0; i < SPECTRUM_BARS; i++) {
      const level = state.isPlaying ? (spectrumTargets[i] || 0) : 0;
      const targetH = maxH * level;

      // Fast attack, crisp gravity-like decay for bars
      const speed = targetH > spectrumHeights[i] ? 32 : 13;
      const factor = 1 - Math.exp(-speed * dt);
      spectrumHeights[i] += (targetH - spectrumHeights[i]) * factor;
      if (spectrumHeights[i] < 0.2) spectrumHeights[i] = 0;
      if (Math.abs(targetH - spectrumHeights[i]) > 0.12) anyMoving = true;

      const h = spectrumHeights[i];

      // Peak-hold cap physics (push up immediately, hold 180ms, then drift down with gravity)
      if (h >= spectrumPeaks[i]) {
        spectrumPeaks[i] = h;
        spectrumPeakHoldUntil[i] = now + 180;
        spectrumPeakVel[i] = 0;
      } else if (now > spectrumPeakHoldUntil[i]) {
        spectrumPeakVel[i] += 58 * dt;
        spectrumPeaks[i] = Math.max(h, spectrumPeaks[i] - spectrumPeakVel[i] * dt);
      }
      if (spectrumPeaks[i] > 0.25) anyMoving = true;

      const x = i * (barW + gap);

      // Draw bottom-aligned crisp bar
      if (h > 0.4) {
        const y = baselineY - h;
        ctx.fillStyle = barGrad;
        ctx.fillRect(x, y, barW, h);
      }

      // Draw floating TTPlayer peak-hold cap
      if (spectrumPeaks[i] > 0.6) {
        const peakY = Math.max(0.5, baselineY - spectrumPeaks[i] - capH - 1.0);
        ctx.fillStyle = '#9be8ff';
        ctx.fillRect(x, peakY, barW, capH);
      }
    }

    ctx.restore();
    return anyMoving;
  }

  function startLyricAnimationLoop() {
    if (state.rafId) cancelAnimationFrame(state.rafId);
    state.lastRafTime = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - state.lastRafTime) / 1000));
      state.lastRafTime = now;

      if (state.isPlaying && state.currentTrack && !state.currentTrack.isDemo) {
        const elapsedSinceSync = (now - state.lastSyncTimestamp) / 1000;
        const smoothTime = state.currentTime + Math.min(0.25, Math.max(0, elapsedSinceSync));
        syncActiveLyric(smoothTime);
      }

      const spectrumMoving = renderSpectrumFrame(now, dt);

      // Smooth damped spring scroll between lines
      if (
        state.lyricsOverlayOpen &&
        state.targetLyricScrollTop !== null &&
        now > state.manualScrollUntil
      ) {
        const diff = state.targetLyricScrollTop - amLyricsScroll.scrollTop;
        if (Math.abs(diff) > 0.35) {
          const factor = 1 - Math.exp(-7.2 * dt);
          amLyricsScroll.scrollTop += diff * factor;
        }
      }

      if (state.isPlaying || state.lyricsOverlayOpen || spectrumMoving) {
        state.rafId = requestAnimationFrame(tick);
      } else {
        state.rafId = null;
      }
    };
    state.rafId = requestAnimationFrame(tick);
  }

  function updatePlayingIndicators() {
    const playingAlbumId = state.currentAlbum?.id || null;
    const playingTrackId = state.currentTrack?.id || null;

    libraryContent.querySelectorAll('.album-card').forEach((card) => {
      const id = card.getAttribute('data-album-id');
      const dot = card.querySelector('.album-sync-dot');
      if (dot) {
        dot.classList.toggle('playing', id === playingAlbumId && state.isPlaying);
      }
    });

    libraryContent.querySelectorAll('.track-row').forEach((row) => {
      const idx = parseInt(row.getAttribute('data-track-index'), 10);
      const album = findAlbumById(state.expandedAlbumId);
      const track = album?.tracks[idx];
      const isCurrent = track && track.id === playingTrackId;
      row.classList.toggle('playing', !!isCurrent);
      const numEl = row.querySelector('.track-num');
      if (numEl && track) {
        numEl.textContent = (isCurrent && state.isPlaying) ? '▶' : (track.trackNumber || idx + 1);
      }
    });

    libraryContent.querySelectorAll('.song-row').forEach((row) => {
      const idx = parseInt(row.getAttribute('data-song-index'), 10);
      const tid = row.getAttribute('data-track-id');
      const isCurrent = tid && tid === playingTrackId;
      row.classList.toggle('playing', !!isCurrent);
      const numEl = row.querySelector('.song-idx');
      if (numEl) {
        numEl.textContent = (isCurrent && state.isPlaying) ? '▶' : (idx + 1);
      }
    });
  }

  function playQueueAt(items, index) {
    if (!items || !items[index]) return;
    clearDemoTimer();
    state.queue = items;
    state.queueIndex = index;
    const { track, album } = items[index];
    state.currentAlbum = album;
    state.currentTrack = track;
    state.currentTime = 0;
    state.lastSyncTimestamp = performance.now();
    state.duration = track.duration || 0;
    state.ipodScreenMode = 'playing';
    state.parsedLyrics = parseLrcLyrics(track.lyrics);
    state.activeLyricIndex = -1;
    renderLyricsDrawer();

    if (track.isDemo || !track.path) {
      state.isPlaying = true;
      showToast(`Showcase: "${track.title}" — Open a local folder (⌘O) for real audio`);
      startDemoPlaybackTimer();
      updateIpodPanel();
      updatePlayingIndicators();
      return;
    }

    postNative({
      action: 'playTrack',
      path: track.path,
      trackId: track.id,
      duration: track.duration || 0
    });
    updateIpodPanel();
    updatePlayingIndicators();
  }

  function playAlbumAt(album, index) {
    const items = album.tracks.map((track) => ({ track, album }));
    playQueueAt(items, index);
  }

  function startDemoPlaybackTimer() {
    clearDemoTimer();
    state.demoTimer = setInterval(() => {
      if (!state.isPlaying) return;
      state.currentTime += 0.5;
      if (state.currentTime >= state.duration) {
        nextTrack();
      } else {
        updateProgressUI();
      }
    }, 500);
  }

  function clearDemoTimer() {
    if (state.demoTimer) {
      clearInterval(state.demoTimer);
      state.demoTimer = null;
    }
  }

  function togglePlayPause() {
    if (!state.currentTrack) {
      const selected = findAlbumById(state.selectedAlbumId) || state.library.artists[0]?.albums[0];
      if (selected && selected.tracks.length > 0) {
        playAlbumAt(selected, 0);
      }
      return;
    }
    if (state.currentTrack.isDemo) {
      state.isPlaying = !state.isPlaying;
      updateIpodPanel();
      updatePlayingIndicators();
      return;
    }
    postNative({ action: 'togglePlayPause' });
  }

  function nextTrack() {
    if (!state.queue.length) return;
    const nextIdx = (state.queueIndex + 1) % state.queue.length;
    playQueueAt(state.queue, nextIdx);
  }

  function prevTrack() {
    if (!state.queue.length) return;
    if (state.currentTime > 3) {
      seekTo(0);
      return;
    }
    const prevIdx = (state.queueIndex - 1 + state.queue.length) % state.queue.length;
    playQueueAt(state.queue, prevIdx);
  }

  function seekTo(seconds) {
    if (!state.currentTrack) return;
    state.currentTime = Math.max(0, Math.min(seconds, state.duration));
    if (!state.currentTrack.isDemo) {
      postNative({ action: 'seek', time: state.currentTime });
    }
    updateProgressUI();
  }

  function updateIpodPanel() {
    const totalSongs = state.library.totalSongs || 0;
    const usedGB = state.library.isDemo ? 22.6 : parseFloat(formatGB(state.library.totalSizeBytes || 0));
    const freeGB = Math.max(0, 120 - usedGB).toFixed(1);

    ipodSongCount.textContent = totalSongs;
    ipodUsedLabel.textContent = `songs · ${usedGB.toFixed(1)} GB used`;
    ipodFreeLabel.textContent = `${freeGB} GB free`;

    if (onIpodCountEl) {
      if (state.library.isDemo) {
        onIpodCountEl.textContent = state.library.onIpodCount || 701;
      } else {
        onIpodCountEl.textContent = totalSongs;
      }
    }

    const showPlaying = state.ipodScreenMode === 'playing' && state.currentTrack;
    ipodSummaryView.classList.toggle('active', !showPlaying);
    ipodPlayingView.classList.toggle('active', !!showPlaying);
    ipodScreenTitle.textContent = showPlaying ? (state.isPlaying ? 'NOW PLAYING' : 'PAUSED') : 'MUSIC BRIDGE';

    if (state.currentTrack) {
      const coverSrc = state.currentTrack.artworkDataUrl || state.currentAlbum?.artworkDataUrl || '';
      ipodNpArt.style.backgroundImage = coverSrc ? `url("${coverSrc}")` : 'none';
      ipodNpTitle.textContent = state.currentTrack.title;
      ipodNpArtist.textContent = state.currentTrack.artist;
      ipodNpAlbum.textContent = state.currentTrack.album;

      npDock.classList.remove('hidden');
      const fallbackArt = makeCoverSVG(state.currentTrack.title, state.currentTrack.artist, '#33363f', '#181a1f');
      const finalArt = coverSrc || fallbackArt;
      npDockArt.src = finalArt;
      npDockTitle.textContent = state.currentTrack.title;
      npDockSub.textContent = `${state.currentTrack.artist} · ${state.currentTrack.album}`;
      npPlayBtn.textContent = state.isPlaying ? '⏸' : '▶';
      npLyricsToggle.classList.toggle('active', state.lyricsOverlayOpen);

      amLyricsOverlay.classList.toggle('hidden', !state.lyricsOverlayOpen);
      amLyricsBg.style.backgroundImage = `url("${finalArt}")`;
      amCoverArt.src = finalArt;
      amCoverArt.classList.toggle('playing', state.isPlaying);
      amTrackTitle.textContent = state.currentTrack.title;
      amTrackArtist.textContent = `${state.currentTrack.artist} — ${state.currentTrack.album}`;
      amTrackBadge.textContent = `${state.currentTrack.formatLabel} ${state.currentTrack.sampleRateLabel}`.replace(' /', '');
      amPlayBtn.textContent = state.isPlaying ? '⏸' : '▶';

      updateProgressUI();
    } else {
      npDock.classList.add('hidden');
      amLyricsOverlay.classList.add('hidden');
    }

    // Bottom Sync / Playback Caption
    if (state.currentTrack && state.isPlaying) {
      syncLine1.textContent = `Playing · ${state.currentTrack.title}`;
      syncLine2.textContent = `${formatDuration(state.currentTime)} / ${formatDuration(state.duration)} · ${state.currentTrack.artist}`;
      syncActionBtn.textContent = 'Pause';
      syncActionBtn.classList.add('active-dark');
    } else if (state.toSyncAlbumIds.size > 0) {
      syncLine1.textContent = `${state.toSyncAlbumIds.size} album(s) queued to sync`;
      syncLine2.textContent = `${freeGB} GB free after sync`;
      syncActionBtn.textContent = `Sync (${state.toSyncAlbumIds.size})`;
      syncActionBtn.classList.add('active-dark');
    } else {
      syncLine1.textContent = 'Nothing new to sync';
      syncLine2.textContent = `${freeGB} GB free after sync`;
      syncActionBtn.textContent = state.currentTrack ? 'Resume' : 'All synced';
      syncActionBtn.classList.toggle('active-dark', !!state.currentTrack);
    }

    if (!state.currentTrack) {
      const pct = Math.min(100, Math.max(4, (usedGB / 120) * 100));
      storageBarFill.style.width = `${pct}%`;
    }
  }

  function updateProgressUI() {
    const dur = state.duration || 1;
    const pct = Math.min(100, Math.max(0, (state.currentTime / dur) * 100));
    ipodNpBarFill.style.width = `${pct}%`;
    ipodTimeElapsed.textContent = formatDuration(state.currentTime);
    ipodTimeRemaining.textContent = `-${formatDuration(Math.max(0, dur - state.currentTime))}`;

    amProgressFill.style.width = `${pct}%`;
    amTimeElapsed.textContent = formatDuration(state.currentTime);
    amTimeRemaining.textContent = `-${formatDuration(Math.max(0, dur - state.currentTime))}`;

    if (state.currentTrack && state.isPlaying) {
      storageBarFill.style.width = `${pct}%`;
      syncLine2.textContent = `${formatDuration(state.currentTime)} / ${formatDuration(state.duration)} · ${state.currentTrack.artist}`;
    }
    if (!state.isPlaying || state.currentTrack?.isDemo) {
      syncActiveLyric(state.currentTime);
    }
  }

  function showVolumeOverlay(vol) {
    ipodVolFill.style.width = `${Math.round(vol * 100)}%`;
    ipodVolumeOverlay.classList.add('visible');
    clearTimeout(volumeToastTimer);
    volumeToastTimer = setTimeout(() => ipodVolumeOverlay.classList.remove('visible'), 1100);
  }

  // Native window dragging from topbar empty area
  const topbarEl = document.getElementById('topbar');
  if (topbarEl) {
    topbarEl.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      if (e.target.closest('button, input, a, .search-pill, .filter-pills, .nav-tabs')) return;
      postNative({ action: 'startWindowDrag' });
    });
  }
  if (amLyricsOverlay) {
    amLyricsOverlay.addEventListener('mousedown', (e) => {
      if (e.button !== 0 || e.clientY > 56) return;
      if (e.target.closest('button')) return;
      postNative({ action: 'startWindowDrag' });
    });
  }

  function renderSourcesList() {
    if (!sourcesListEl) return;
    const list = state.sources || [];

    // Update topbar status label
    if (list.length === 0) {
      libraryStatusDot.classList.remove('local-active');
      libraryStatusLabel.textContent = 'Add Sources';
    } else {
      libraryStatusDot.classList.add('local-active');
      const hasLocal = list.some((s) => s.type === 'local');
      const hasSmb = list.some((s) => s.type === 'smb');
      if (hasLocal && hasSmb) {
        libraryStatusLabel.textContent = `Local + SMB (${list.length})`;
      } else if (list.length === 1) {
        libraryStatusLabel.textContent = list[0].name;
      } else {
        libraryStatusLabel.textContent = `${list.length} Sources`;
      }
    }

    if (list.length === 0) {
      sourcesListEl.innerHTML = '<div class="sources-empty">No music sources yet. Add a local folder or connect an SMB share.</div>';
      return;
    }

    sourcesListEl.innerHTML = list.map((src) => {
      const badgeClass = src.type === 'smb' ? 'smb' : 'local';
      const badgeText = src.type === 'smb' ? 'SMB' : 'LOCAL';
      const dotClass = src.connected === false ? 'offline' : '';
      const subText = src.smbUrl ? `${src.smbUrl}${src.smbSubpath ? '/' + src.smbSubpath : ''}` : src.path;
      return `
        <div class="source-item">
          <div class="source-item-left">
            <span class="source-dot ${dotClass}" title="${src.connected === false ? 'Offline' : 'Connected'}"></span>
            <div class="source-meta">
              <div class="source-name-row">
                <span class="source-name">${escapeHtml(src.name)}</span>
                <span class="source-badge ${badgeClass}">${badgeText}</span>
              </div>
              <div class="source-path" title="${escapeAttr(src.path)}">${escapeHtml(subText)}</div>
            </div>
          </div>
          <button class="source-remove-btn" data-remove-source="${escapeAttr(src.id)}" title="Remove source">✕</button>
        </div>
      `;
    }).join('');

    sourcesListEl.querySelectorAll('[data-remove-source]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-remove-source');
        if (id) postNative({ action: 'removeSource', id });
      });
    });
  }

  // Event Listeners
  document.querySelectorAll('.nav-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.nav-tab').forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      const targetTab = tab.dataset.tab;
      if (targetTab === 'ipod') {
        state.ipodScreenMode = state.currentTrack ? 'playing' : 'summary';
        updateIpodPanel();
      } else {
        state.activeTab = targetTab;
        renderLibrary();
      }
    });
  });

  document.querySelectorAll('.filter-pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      document.querySelectorAll('.filter-pill').forEach((p) => p.classList.remove('active'));
      pill.classList.add('active');
      state.filter = pill.dataset.filter;
      renderLibrary();
    });
  });

  searchInput.addEventListener('input', (e) => {
    state.searchQuery = e.target.value;
    renderLibrary();
  });

  document.getElementById('openFolderBtn').addEventListener('click', () => postNative({ action: 'openFolder' }));
  document.getElementById('folderStatusBtn').addEventListener('click', () => {
    settingsPopover.classList.toggle('hidden');
  });
  document.getElementById('ejectBtn').addEventListener('click', () => postNative({ action: 'openFolder' }));
  document.getElementById('browseFolderBtn').addEventListener('click', () => {
    postNative({ action: 'addLocalFolder' });
  });

  document.getElementById('rescanBtn').addEventListener('click', () => {
    postNative({ action: 'rescanAll' });
  });

  if (toggleSmbFormBtn) {
    toggleSmbFormBtn.addEventListener('click', () => {
      smbForm.classList.toggle('hidden');
      if (!smbForm.classList.contains('hidden')) {
        smbUrlInput.focus();
      }
    });
  }

  if (connectSmbBtn) {
    connectSmbBtn.addEventListener('click', () => {
      const url = smbUrlInput.value.trim();
      if (!url) {
        smbStatusMsg.textContent = 'Enter smb://host/share';
        smbStatusMsg.classList.add('error');
        return;
      }
      smbStatusMsg.classList.remove('error');
      smbStatusMsg.textContent = 'Mounting SMB share…';
      connectSmbBtn.disabled = true;
      postNative({
        action: 'connectSMB',
        url,
        username: smbUserInput.value.trim(),
        password: smbPassInput.value,
        subpath: smbSubpathInput.value.trim()
      });
    });
  }

  document.getElementById('settingsBtn').addEventListener('click', () => {
    settingsPopover.classList.toggle('hidden');
  });
  document.getElementById('closeSettingsBtn').addEventListener('click', () => {
    settingsPopover.classList.add('hidden');
  });
  settingsPopover.addEventListener('click', (e) => {
    if (e.target === settingsPopover) settingsPopover.classList.add('hidden');
  });

  volumeSlider.addEventListener('input', (e) => {
    state.volume = parseInt(e.target.value, 10) / 100;
    postNative({ action: 'setVolume', volume: state.volume });
    showVolumeOverlay(state.volume);
  });

  // iPod Click Wheel Controls
  document.getElementById('wheelMenuBtn').addEventListener('click', () => {
    if (state.currentTrack) {
      state.ipodScreenMode = state.ipodScreenMode === 'playing' ? 'summary' : 'playing';
      updateIpodPanel();
    } else {
      showToast('Select an album or track to view Now Playing');
    }
  });
  document.getElementById('wheelPlayBtn').addEventListener('click', togglePlayPause);
  document.getElementById('wheelCenterBtn').addEventListener('click', togglePlayPause);
  document.getElementById('wheelPrevBtn').addEventListener('click', prevTrack);
  document.getElementById('wheelNextBtn').addEventListener('click', nextTrack);

  npPlayBtn.addEventListener('click', togglePlayPause);
  npPrevBtn.addEventListener('click', prevTrack);
  npNextBtn.addEventListener('click', nextTrack);
  const toggleAmLyrics = () => {
    state.lyricsOverlayOpen = !state.lyricsOverlayOpen;
    updateIpodPanel();
    if (state.lyricsOverlayOpen) {
      const activeLine = amLyricsScroll.querySelector('.am-line.active');
      if (activeLine) {
        const containerH = amLyricsScroll.clientHeight;
        const target = Math.max(0, activeLine.offsetTop - containerH * 0.42 + activeLine.offsetHeight * 0.5);
        amLyricsScroll.scrollTop = target;
        state.targetLyricScrollTop = target;
      }
      startLyricAnimationLoop();
    }
  };
  amLyricsScroll.addEventListener('wheel', () => {
    state.manualScrollUntil = performance.now() + 2500;
  }, { passive: true });
  npLyricsToggle.addEventListener('click', toggleAmLyrics);
  npDockArt.addEventListener('click', toggleAmLyrics);
  amCloseBtn.addEventListener('click', () => {
    state.lyricsOverlayOpen = false;
    updateIpodPanel();
  });
  amPlayBtn.addEventListener('click', togglePlayPause);
  amPrevBtn.addEventListener('click', prevTrack);
  amNextBtn.addEventListener('click', nextTrack);
  amProgressWrap.addEventListener('click', (e) => {
    if (!state.currentTrack || !state.duration) return;
    const rect = amProgressWrap.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    seekTo(pct * state.duration);
  });

  document.getElementById('clickWheel').addEventListener('wheel', (e) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.04 : -0.04;
    state.volume = Math.max(0, Math.min(1, state.volume + delta));
    volumeSlider.value = Math.round(state.volume * 100);
    postNative({ action: 'setVolume', volume: state.volume });
    showVolumeOverlay(state.volume);
  }, { passive: false });

  ipodProgressWrap.addEventListener('click', (e) => {
    if (!state.currentTrack || !state.duration) return;
    const rect = ipodProgressWrap.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    seekTo(pct * state.duration);
  });

  storageBarWrap.addEventListener('click', (e) => {
    if (!state.currentTrack || !state.duration) return;
    const rect = storageBarWrap.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    seekTo(pct * state.duration);
  });

  syncActionBtn.addEventListener('click', () => {
    if (state.currentTrack) {
      togglePlayPause();
    } else if (state.toSyncAlbumIds.size > 0) {
      state.toSyncAlbumIds.forEach((id) => state.onIpodAlbumIds.add(id));
      state.toSyncAlbumIds.clear();
      showToast('Synced to iPod classic (2008)');
      updateIpodPanel();
      renderLibrary();
    } else {
      postNative({ action: 'openFolder' });
    }
  });

  // Keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && state.lyricsOverlayOpen) {
      state.lyricsOverlayOpen = false;
      updateIpodPanel();
      return;
    }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'f') {
      e.preventDefault();
      searchInput.focus();
      searchInput.select();
      return;
    }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'o') {
      e.preventDefault();
      postNative({ action: 'openFolder' });
      return;
    }
    const tag = document.activeElement?.tagName?.toLowerCase();
    if (tag === 'input' || tag === 'textarea') return;

    if (e.code === 'Space') {
      e.preventDefault();
      togglePlayPause();
    } else if (e.code === 'ArrowRight') {
      nextTrack();
    } else if (e.code === 'ArrowLeft') {
      prevTrack();
    }
  });

  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (state.activeTab === 'songs') {
        const scrollBox = document.getElementById('songsScrollContainer');
        if (scrollBox) scrollBox.dispatchEvent(new Event('scroll'));
        return;
      }
      const nextCols = getAlbumGridCols();
      if (nextCols !== state.lastAlbumCols) {
        renderLibrary(false);
      }
    }, 60);
  });

  // Native Events from Swift
  window.onNativeEvent = (event, payload) => {
    switch (event) {
      case 'sourcesUpdated':
        state.sources = Array.isArray(payload) ? payload : [];
        renderSourcesList();
        break;
      case 'smbConnecting':
        if (smbStatusMsg) {
          smbStatusMsg.classList.remove('error');
          smbStatusMsg.textContent = 'Connecting to SMB…';
        }
        break;
      case 'smbConnectResult':
        if (connectSmbBtn) connectSmbBtn.disabled = false;
        if (payload && payload.ok) {
          if (smbStatusMsg) {
            smbStatusMsg.classList.remove('error');
            smbStatusMsg.textContent = `Mounted ${payload.name}`;
          }
          if (smbUrlInput) smbUrlInput.value = '';
          if (smbPassInput) smbPassInput.value = '';
          if (smbSubpathInput) smbSubpathInput.value = '';
          if (smbForm) smbForm.classList.add('hidden');
          showToast(`SMB mounted: ${payload.name}`);
        } else {
          if (smbStatusMsg) {
            smbStatusMsg.classList.add('error');
            smbStatusMsg.textContent = payload?.message || 'SMB mount failed';
          }
          showToast(payload?.message || 'SMB mount failed');
        }
        break;
      case 'scanStarted':
        if (scanProgressPill) {
          scanProgressPill.classList.remove('hidden');
          scanProgressText.textContent = 'Scanning music sources…';
          scanProgressFill.style.width = '6%';
        }
        break;
      case 'scanProgress':
        if (scanProgressPill && payload) {
          scanProgressPill.classList.remove('hidden');
          const scanned = payload.scanned || 0;
          const total = payload.total || 0;
          if (payload.phase === 'discover') {
            scanProgressText.textContent = `Discovering files… ${scanned} found`;
            scanProgressFill.style.width = '12%';
          } else if (total > 0) {
            const pct = Math.min(100, Math.round((scanned / total) * 100));
            scanProgressText.textContent = `Scanning songs · ${scanned} / ${total} (${pct}%)`;
            scanProgressFill.style.width = `${Math.max(12, pct)}%`;
          }
        }
        break;
      case 'libraryLoaded':
        if (scanProgressPill) scanProgressPill.classList.add('hidden');
        state.hasLoadedOnce = true;
        if (payload && payload.totalSongs > 0) {
          state.library = payload;
          state.library.isDemo = false;
          state.expandedAlbumId = null;
          state.selectedAlbumId = payload.artists[0]?.albums[0]?.id || null;
          state.onIpodAlbumIds.clear();
          payload.artists.forEach((ar) => ar.albums.forEach((al) => state.onIpodAlbumIds.add(al.id)));

          renderSourcesList();
          showToast(`Loaded ${payload.totalSongs} songs`);
          renderLibrary();
          updateIpodPanel();
        } else {
          state.library = { folderPath: '', totalSongs: 0, totalSizeBytes: 0, artists: [] };
          renderSourcesList();
          renderLibrary();
          updateIpodPanel();
        }
        break;
      case 'noLocalMusicYet':
        if (scanProgressPill) scanProgressPill.classList.add('hidden');
        state.hasLoadedOnce = true;
        state.library = { folderPath: '', totalSongs: 0, totalSizeBytes: 0, artists: [] };
        renderSourcesList();
        renderLibrary();
        updateIpodPanel();
        break;
      case 'playbackTime':
        state.currentTime = payload.currentTime || 0;
        state.lastSyncTimestamp = performance.now();
        if (payload.duration > 0) state.duration = payload.duration;
        updateProgressUI();
        break;
      case 'playbackState':
        state.isPlaying = !!payload.isPlaying;
        if (state.isPlaying) {
          state.lastSyncTimestamp = performance.now();
        }
        startLyricAnimationLoop();
        updateIpodPanel();
        updatePlayingIndicators();
        break;
      case 'audioSpectrum':
        if (payload && Array.isArray(payload.bands)) {
          for (let i = 0; i < SPECTRUM_BARS; i++) {
            spectrumTargets[i] = Math.max(0, Math.min(1, payload.bands[i] || 0));
          }
          if (!state.rafId) startLyricAnimationLoop();
        }
        break;
      case 'trackFinished':
        nextTrack();
        break;
      case 'playbackError':
        showToast(payload.message || 'Playback error');
        break;
    }
  };

  function escapeHtml(str) {
    return String(str || '').replace(/[&<>"']/g, (m) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[m]));
  }

  function escapeAttr(str) {
    return escapeHtml(str);
  }

  // Initial render
  renderLibrary();
  updateIpodPanel();
  postNative({ action: 'ready' });
})();
