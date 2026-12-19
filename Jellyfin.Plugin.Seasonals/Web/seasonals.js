/*
* Seasonals Plugin (Client Side Manager Logic)
*/

(function () {
    if (window.seasonalsLoaded) {
        console.warn("🎉 Seasonals: Seasonals already loaded, skipping duplicate execution.");
        return;
    }
    window.seasonalsLoaded = true;

    // MARK: Version
    const PLUGIN_VERSION = '4.0.0.0';

    const STATE = {
        jellyfinData: {
            pluginVersion: PLUGIN_VERSION
        }
    };

    const RESOURCES = /seasonals\.js/.test(document.currentScript?.src)
        ? document.currentScript.src.replace(/seasonals\.js.*$/, '')
        : '../Seasonals/Resources/';

    // The animations themselves live in engine.js (source: web-src/src/themes.js)
    const THEMES = [
        'autumn', 'birthday', 'carnival', 'cherryblossom', 'christmas', 'earthday', 'easter', 'eid', 'eurovision',
        'filmnoir', 'fireworks', 'frost', 'friday13', 'halloween', 'hearts', 'marioday', 'matrix', 'nightsky',
        'oktoberfest', 'olympia', 'oscar', 'pride', 'rain', 'resurrection', 'santa', 'snowfall', 'snowflakes',
        'snowstorm', 'space', 'spooky', 'sports', 'spring', 'starwars', 'storm', 'summer', 'underwater',
    ];

    const CLIENT_MENU_TRANSLATIONS = {
        'en': {
            title: 'Seasonal Settings',
            groupGeneral: 'General',
            groupThemes: 'Force Theme',
            enabledLabel: 'Enable Seasonals',
            enabledDesc: 'Toggle the entire seasonal visual effects.',
            clientMenuLocationLabel: 'Menu Location',
            clientMenuLocationDesc: 'Choose where the settings button is displayed.',
            clientMenuLocationMobileLabel: 'Menu Location (Mobile)',
            clientMenuLocationMobileDesc: 'Choose where the settings button is displayed on mobile devices.',
            playDurationLabel: 'Play Duration (Seconds)',
            playDurationDesc: 'Number of seconds after which effects stop (0 = continuous).',
            playDurationPlaceholder: '0 (Continuous)',
            performanceLabel: 'Performance',
            performanceDesc: 'Low saves battery: fewer effects, 30 fps. Auto picks it on battery or on weak devices.',
            performanceAuto: 'Automatic',
            performanceHigh: 'High quality',
            performanceLow: 'Low (saves battery)',
            themeSelectLabel: 'Force Theme',
            themeSelectDesc: 'Select a theme to preview or force it permanently.',
            saveBtn: 'Save & Reload',
            resetBtn: 'Load Server Defaults',
            resetTitle: 'Reset to Server Defaults',
            confirmReset: 'Reset all local seasonal settings to server defaults?'
        },
        'de': {
            title: 'Saisonale Einstellungen',
            groupGeneral: 'Allgemein',
            groupThemes: 'Thema erzwingen',
            enabledLabel: 'Effekte aktivieren',
            enabledDesc: 'Schaltet alle saisonalen visuellen Effekte ein/aus.',
            clientMenuLocationLabel: 'Position des Einstellungs-Symbols',
            clientMenuLocationDesc: 'Wähle aus, wo das Einstellungs-Symbol angezeigt wird.',
            clientMenuLocationMobileLabel: 'Position des Einstellungs-Symbols (Mobil)',
            clientMenuLocationMobileDesc: 'Wähle aus, wo das Einstellungs-Symbol auf mobilen Geräten angezeigt wird.',
            playDurationLabel: 'Wiedergabedauer (Sekunden)',
            playDurationDesc: 'Anzahl an Sekunden, nach denen die Effekte stoppen (0 = unbegrenzt).',
            playDurationPlaceholder: '0 (Dauerhaft)',
            performanceLabel: 'Leistung',
            performanceDesc: 'Niedrig spart Akku: weniger Effekte, 30 fps. Automatisch wählt dies im Akkubetrieb oder auf schwachen Geräten.',
            performanceAuto: 'Automatisch',
            performanceHigh: 'Hohe Qualität',
            performanceLow: 'Niedrig (spart Akku)',
            themeSelectLabel: 'Thema erzwingen',
            themeSelectDesc: 'Wähle ein Thema aus, um es dauerhaft zu erzwingen oder als Vorschau anzuzeigen.',
            saveBtn: 'Speichern & Neu laden',
            resetBtn: 'Server-Standardwerte laden',
            resetTitle: 'Auf Server-Standardwerte zurücksetzen',
            confirmReset: 'Alle lokalen saisonalen Einstellungen auf Server-Standardwerte zurücksetzen?'
        },
        'es': {
            title: 'Ajustes de Seasonals',
            groupGeneral: 'General',
            groupThemes: 'Forzar Tema',
            enabledLabel: 'Habilitar Seasonals',
            enabledDesc: 'Activa o desactiva los efectos visuales estacionales.',
            clientMenuLocationLabel: 'Ubicación de ajustes',
            clientMenuLocationDesc: 'Elige dónde se muestra el botón de ajustes.',
            clientMenuLocationMobileLabel: 'Ubicación de ajustes (Móvil)',
            clientMenuLocationMobileDesc: 'Elige dónde se muestra el botón de ajustes en dispositivos móviles.',
            playDurationLabel: 'Duración de reproducción (segundos)',
            playDurationDesc: 'Segundos tras los cuales se detienen los efectos (0 = continuo).',
            playDurationPlaceholder: '0 (Continuo)',
            performanceLabel: 'Rendimiento',
            performanceDesc: 'Bajo ahorra batería: menos efectos, 30 fps. Automático lo elige con batería o en dispositivos lentos.',
            performanceAuto: 'Automático',
            performanceHigh: 'Alta calidad',
            performanceLow: 'Bajo (ahorra batería)',
            themeSelectLabel: 'Forzar Tema',
            themeSelectDesc: 'Selecciona un tema para previsualizarlo o forzarlo permanentemente.',
            saveBtn: 'Guardar y recargar',
            resetBtn: 'Cargar valores del servidor',
            resetTitle: 'Restablecer a valores del servidor',
            confirmReset: '¿Restablecer todos los ajustes locales de Seasonals a los valores predeterminados del servidor?'
        },
        'fr': {
            title: 'Paramètres de Seasonals',
            groupGeneral: 'Général',
            groupThemes: 'Forcer le Thème',
            enabledLabel: 'Activer Seasonals',
            enabledDesc: 'Activer ou désactiver les effets visuels saisonniers.',
            clientMenuLocationLabel: 'Emplacement des paramètres',
            clientMenuLocationDesc: 'Choisissez où afficher le bouton des paramètres.',
            clientMenuLocationMobileLabel: 'Emplacement des paramètres (Mobile)',
            clientMenuLocationMobileDesc: 'Choisissez où afficher le bouton des paramètres sur les appareils mobiles.',
            playDurationLabel: 'Durée d\'affichage (secondes)',
            playDurationDesc: 'Nombre de secondes après lesquelles les effets s\'arrêtent (0 = continu).',
            playDurationPlaceholder: '0 (Continu)',
            performanceLabel: 'Performances',
            performanceDesc: 'Basse économise la batterie : moins d\'effets, 30 ips. Automatique la choisit sur batterie ou sur un appareil lent.',
            performanceAuto: 'Automatique',
            performanceHigh: 'Haute qualité',
            performanceLow: 'Basse (économise la batterie)',
            themeSelectLabel: 'Forcer le Thème',
            themeSelectDesc: 'Sélectionnez un thème pour le prévisualiser ou le forcer de manière permanente.',
            saveBtn: 'Enregistrer et recharger',
            resetBtn: 'Charger les valeurs par défaut',
            resetTitle: 'Réinitialiser aux valeurs du serveur',
            confirmReset: 'Réinitialiser tous les paramètres locaux de Seasonals aux valeurs par défaut du serveur ?'
        },
        'it': {
            title: 'Impostazioni Seasonals',
            groupGeneral: 'Generale',
            groupThemes: 'Forza Tema',
            enabledLabel: 'Abilita Seasonals',
            enabledDesc: 'Attiva o disattiva gli effetti visivi stagionali.',
            clientMenuLocationLabel: 'Posizione impostazioni',
            clientMenuLocationDesc: 'Scegli dove mostrare il pulsante delle impostazioni.',
            clientMenuLocationMobileLabel: 'Posizione impostazioni (Mobile)',
            clientMenuLocationMobileDesc: 'Scegli dove mostrare il pulsante delle impostazioni sui dispositivi mobili.',
            playDurationLabel: 'Durata di riproduzione (secondi)',
            playDurationDesc: 'Numero di secondi dopo i quali gli effetti si interrompono (0 = continuo).',
            playDurationPlaceholder: '0 (Continuo)',
            performanceLabel: 'Prestazioni',
            performanceDesc: 'Basse risparmiano batteria: meno effetti, 30 fps. Automatico le sceglie a batteria o su dispositivi lenti.',
            performanceAuto: 'Automatico',
            performanceHigh: 'Alta qualità',
            performanceLow: 'Basse (risparmia batteria)',
            themeSelectLabel: 'Forza Tema',
            themeSelectDesc: 'Seleziona un tema per l\'anteprima o forzalo permanentemente.',
            saveBtn: 'Salva e ricarica',
            resetBtn: 'Carica valori del server',
            resetTitle: 'Ripristina valori del server',
            confirmReset: 'Ripristinare tutte le impostazioni locali di Seasonals ai valori predefiniti del server?'
        }
    };

    function getCurrentLocale() {
        let locale = null;
        try {
            if (window.ApiClient && typeof window.ApiClient.deviceId === 'function') {
                const deviceId = window.ApiClient.deviceId();
                if (deviceId) {
                    const deviceKey = `${deviceId}-language`;
                    const val = localStorage.getItem(deviceKey);
                    if (val) locale = val.toLowerCase();
                }
            }
            if (!locale) {
                const val = localStorage.getItem("language");
                if (val) locale = val.toLowerCase();
            }
        } catch (e) {
            console.warn("🎉 Seasonals: Could not access localStorage for language:", e);
        }
        if (!locale) {
            const langAttr = document.documentElement.getAttribute("lang");
            if (langAttr) {
                locale = langAttr.toLowerCase();
            }
        }
        if (!locale) {
            const navLang = navigator.language || navigator.userLanguage;
            locale = navLang ? navLang.toLowerCase() : "en";
        }
        return locale.split('-')[0].toLowerCase();
    }

    const SeasonalSettingsManager = {
        initialized: false,
        config: null,
        pause() { }, // both replaced once the menu entries are injected
        resume() { },

        init(config) {
            if (this.initialized) return;
            this.config = config;

            // Only inject settings if enabled on server by admin
            if (this.config && this.config.EnableClientSideToggle !== false) {
                this.injectSettingsIcon();
                this.initialized = true;
                console.log("🎉 Seasonals: Client-Side Settings Manager initialized.");
            }
        },

        getSetting(key, defaultValue) {
            const value = localStorage.getItem(`seasonals-${key}`);
            if (value === null || value === undefined) {
                if (key === 'menuLocation' && this.config) {
                    return this.config.ClientMenuLocation || this.config.clientMenuLocation || defaultValue;
                }
                if (key === 'menuLocationMobile' && this.config) {
                    return this.config.ClientMenuLocationMobile || this.config.clientMenuLocationMobile || defaultValue;
                }
                return defaultValue;
            }
            return value;
        },

        setSetting(key, value) {
            localStorage.setItem(`seasonals-${key}`, value);
        },

        createIcon() {
            const button = document.createElement('button');
            button.type = 'button';

            button.className = 'paper-icon-button-light headerButton seasonal-settings-button';

            button.title = 'Seasonal Settings';
            button.innerHTML = '<img src="../Seasonals/Resources/assets/logo_SW.svg" draggable="false">';

            button.addEventListener('click', (e) => {
                this.toggleSettingsPopup(button);
            });

            return button;
        },

        injectSettingsIcon() {
            const isMobile = /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || window.matchMedia("only screen and (max-width: 768px)").matches;
            const menuLocation = isMobile
                ? this.getSetting('menuLocationMobile', this.config.ClientMenuLocationMobile || this.config.clientMenuLocationMobile || "Sidebar")
                : this.getSetting('menuLocation', this.config.ClientMenuLocation || this.config.clientMenuLocation || "Navbar");
            let debounceTimer = null;

            const tryInject = () => {
                const header = document.querySelector('.skinHeader')
                    || document.querySelector('[class*="skinHeader"]')
                    || document.querySelector('.appHeader')
                    || document.querySelector('[class*="appHeader"]')
                    || document.querySelector('header');

                let targetButton = document.querySelector('[aria-controls="app-sync-play-menu"]');

                if (!targetButton && header) {
                    targetButton = header.querySelector('.headerUserButton')
                        || header.querySelector('[class*="headerUserButton"]')
                        || header.querySelector('.btnMyUser')
                        || header.querySelector('[class*="btnMyUser"]')
                        || header.querySelector('.headerButtonRight')
                        || header.querySelector('[class*="headerButtonRight"]');
                    if (!targetButton) {
                        const candidates = Array.from(header.querySelectorAll('button, a, [role="button"]')).filter(el => {
                            const style = window.getComputedStyle(el);
                            return style.display !== 'none' && style.visibility !== 'hidden';
                        });
                        if (candidates.length > 0) {
                            targetButton = candidates[candidates.length - 1];
                        }
                    }
                }

                const headerRight = targetButton?.parentNode
                    || document.querySelector('.headerRight')
                    || document.querySelector('[class*="headerRight"]')
                    || document.querySelector('.headerButtonRight')?.parentNode
                    || document.querySelector('[class*="headerButtonRight"]')?.parentNode;

                const sidebarPresent = !!(document.querySelector('.sidebarLinks, .mainDrawer-scrollContainer')
                    || document.querySelector('[class*="sidebarLinks"]')
                    || document.querySelector('[class*="mainDrawer"]'));

                const shouldInjectNavbar = menuLocation === 'Navbar' || menuLocation === 'Navbar+Sidebar' || menuLocation === 'Navbar+UserMenu' || menuLocation === 'All' || menuLocation === 'Both';
                const shouldInjectSidebar = menuLocation === 'Sidebar' || menuLocation === 'Navbar+Sidebar' || menuLocation === 'All' || menuLocation === 'Both';
                const shouldInjectUserMenu = menuLocation === 'UserMenu' || menuLocation === 'Navbar+UserMenu' || menuLocation === 'All' || menuLocation === 'Both';

                // 1. Inject to Navbar if "Navbar", "Both" or "All"
                if (shouldInjectNavbar) {
                    if (headerRight && !headerRight.querySelector('.seasonal-settings-button')) {
                        const icon = this.createIcon();
                        const mediaBarBtn = headerRight.querySelector('.media-bar-settings-button');
                        if (mediaBarBtn) {
                            if (mediaBarBtn.nextSibling) {
                                headerRight.insertBefore(icon, mediaBarBtn.nextSibling);
                            } else {
                                headerRight.appendChild(icon);
                            }
                        } else {
                            headerRight.prepend(icon);
                        }
                    }
                }

                // 2. Inject to Sidebar Drawer (Hamburger ☰ Left Drawer in 10.11.x and MUI Drawer in v12)
                if (shouldInjectSidebar) {
                    // 10.11.x Sidebar Drawer
                    const container = document.querySelector('.mainDrawer .customMenuOptions, .mainDrawer .sidebarLinks, .mainDrawer-scrollContainer .sidebarLinks');
                    if (container && !container.querySelector('.seasonal-sidebar-settings-link')) {
                        if (container.classList.contains('customMenuOptions')) {
                            container.style.display = 'block';
                        }

                        let headerEl = container.querySelector('.seasonal-sidebar-header');
                        if (!headerEl && (container.classList.contains('customMenuOptions') || container.classList.contains('sidebarLinks'))) {
                            headerEl = document.createElement('h3');
                            headerEl.className = 'sidebarHeader seasonal-sidebar-header';
                            headerEl.textContent = 'Seasonals';
                        }

                        const link = document.createElement('a');
                        link.className = 'sidebarLink navMenuOption seasonal-sidebar-settings-link lnkMediaFolder';
                        link.href = '#';
                        link.setAttribute('is', 'emby-linkbutton');

                        // Add logo icon
                        const logoImg = document.createElement('img');
                        logoImg.className = 'sidebarLinkIcon navMenuOptionIcon';
                        logoImg.src = '../Seasonals/Resources/assets/logo_SW.svg';
                        logoImg.draggable = false;
                        Object.assign(logoImg.style, {
                            width: '24px',
                            height: '24px',
                            verticalAlign: 'middle',
                            marginRight: '1.2em',
                            pointerEvents: 'none'
                        });

                        // Add text
                        const textSpan = document.createElement('span');
                        textSpan.className = 'sidebarLinkText navMenuOptionText';
                        const lang = getCurrentLocale();
                        const t = CLIENT_MENU_TRANSLATIONS[lang] || CLIENT_MENU_TRANSLATIONS['en'];
                        textSpan.textContent = t.title;

                        link.appendChild(logoImg);
                        link.appendChild(textSpan);

                        link.addEventListener('click', (e) => {
                            e.preventDefault();
                            this.toggleSettingsPopup(link);
                        });

                        const mbLink = container.querySelector('.media-bar-sidebar-settings-link');
                        if (mbLink) {
                            if (mbLink.nextSibling) {
                                container.insertBefore(headerEl, mbLink.nextSibling);
                                container.insertBefore(link, headerEl.nextSibling);
                            } else {
                                container.appendChild(headerEl);
                                container.appendChild(link);
                            }
                        } else {
                            container.appendChild(headerEl);
                            container.appendChild(link);
                        }
                    }

                    // Jellyfin v12 MUI Drawer (.MuiDrawer-paper)
                    const isDashboard = window.location.href.includes('dashboard') || document.body.classList.contains('dashboardDocument');
                    const muiDrawer = document.querySelector('.MuiDrawer-paper');
                    if (muiDrawer && !isDashboard && !muiDrawer.querySelector('.seasonal-sidebar-settings-link')) {
                        const lang = getCurrentLocale();
                        const t = CLIENT_MENU_TRANSLATIONS[lang] || CLIENT_MENU_TRANSLATIONS['en'];

                        const muiList = muiDrawer.querySelector('ul.MuiList-root, .MuiList-root');
                        if (muiList) {
                            const header = document.createElement('div');
                            header.className = 'seasonal-sidebar-header';
                            header.style.padding = '16px 16px 8px 16px';
                            header.style.fontWeight = '500';
                            header.style.fontSize = '0.85rem';
                            header.style.letterSpacing = '0.04em';
                            header.style.opacity = '0.7';
                            header.textContent = 'Seasonals';

                            const li = document.createElement('li');
                            li.className = 'MuiListItem-root seasonal-sidebar-settings-link';
                            li.style.listStyle = 'none';
                            li.innerHTML = `
                                <a class="MuiButtonBase-root MuiListItemButton-root MuiListItemButton-gutters" href="#" style="width: 100%; display: flex; align-items: center; text-decoration: none; color: inherit; padding: 8px 16px;">
                                    <div class="MuiListItemIcon-root" style="min-width: 36px; display: inline-flex; align-items: center;">
                                        <img src="../Seasonals/Resources/assets/logo_SW.svg" style="width: 20px; height: 20px; vertical-align: middle; pointer-events: none;" />
                                    </div>
                                    <div class="MuiListItemText-root">
                                        <span class="MuiTypography-root MuiTypography-body1">${t.title}</span>
                                    </div>
                                </a>
                            `;

                            li.addEventListener('click', (e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                this.toggleSettingsPopup(li);
                            });

                            muiList.appendChild(header);
                            muiList.appendChild(li);
                        }
                    }
                }

                // 3. Inject to User Profile Menu (Top Right Avatar Popup in v12 & 10.11.x, + mypreferencesmenu page)
                if (shouldInjectUserMenu) {
                    const lang = getCurrentLocale();
                    const t = CLIENT_MENU_TRANSLATIONS[lang] || CLIENT_MENU_TRANSLATIONS['en'];

                    // A) 10.11.x Sidebar Drawer - Benutzer Section (.userMenuOptions)
                    const drawerUserOptions = document.querySelector('.mainDrawer .userMenuOptions, .mainDrawer-scrollContainer .userMenuOptions');
                    if (drawerUserOptions && !drawerUserOptions.querySelector('.seasonal-usermenu-drawer-link')) {
                        const link = document.createElement('a');
                        link.className = 'sidebarLink navMenuOption seasonal-usermenu-drawer-link lnkMediaFolder';
                        link.href = '#';
                        link.setAttribute('is', 'emby-linkbutton');

                        const logoImg = document.createElement('img');
                        logoImg.className = 'sidebarLinkIcon navMenuOptionIcon';
                        logoImg.src = '../Seasonals/Resources/assets/logo_SW.svg';
                        logoImg.draggable = false;
                        Object.assign(logoImg.style, {
                            width: '24px',
                            height: '24px',
                            verticalAlign: 'middle',
                            marginRight: '1.2em',
                            pointerEvents: 'none'
                        });

                        const textSpan = document.createElement('span');
                        textSpan.className = 'sidebarLinkText navMenuOptionText';
                        textSpan.textContent = t.title;

                        link.appendChild(logoImg);
                        link.appendChild(textSpan);

                        link.addEventListener('click', (e) => {
                            e.preventDefault();
                            this.toggleSettingsPopup(link);
                        });

                        const mbUserLink = drawerUserOptions.querySelector('.media-bar-usermenu-drawer-link');
                        const btnSettings = drawerUserOptions.querySelector('.btnSettings, [data-itemid="settings"]');
                        if (mbUserLink && mbUserLink.nextSibling) {
                            drawerUserOptions.insertBefore(link, mbUserLink.nextSibling);
                        } else if (btnSettings && btnSettings.nextSibling) {
                            drawerUserOptions.insertBefore(link, btnSettings.nextSibling);
                        } else {
                            drawerUserOptions.appendChild(link);
                        }
                    }

                    // B) Profile Picture Popup Menu (MUI <Menu id="app-user-menu">, Popovers, Modals)
                    const isElementHidden = (el) => {
                        if (!el) return true;
                        if (el.getAttribute('aria-hidden') === 'true') return true;
                        if (el.classList?.contains('MuiModal-hidden')) return true;
                        const popover = el.closest('#app-user-menu, .MuiPopover-root, .MuiModal-root, [role="presentation"]');
                        if (popover) {
                            if (popover.getAttribute('aria-hidden') === 'true') return true;
                            if (popover.classList?.contains('MuiModal-hidden')) return true;
                            const pStyle = window.getComputedStyle(popover);
                            if (pStyle.display === 'none' || pStyle.visibility === 'hidden' || pStyle.opacity === '0') return true;
                        }
                        const style = window.getComputedStyle(el);
                        return style.display === 'none' || style.visibility === 'hidden';
                    };

                    const userMenuCandidates = Array.from(document.querySelectorAll('#app-user-menu, #app-user-menu .MuiMenu-list, #app-user-menu ul, .MuiMenu-paper .MuiMenu-list, .MuiMenu-paper ul, .MuiPopover-paper ul, .MuiModal-root ul, div[role="presentation"] ul, [role="menu"]'))
                        .filter(menu => !menu.closest('.MuiDrawer-root, .MuiDrawer-paper, .mainDrawer, .navDrawer'));
                    let muiUserMenu = userMenuCandidates.find(menu => {
                        if (isElementHidden(menu)) return false;
                        if (menu.closest('.MuiDrawer-root, .MuiDrawer-paper, .mainDrawer, .navDrawer')) return false;
                        if (menu.id === 'app-user-menu' || menu.closest('#app-user-menu')) return true;
                        const items = Array.from(menu.children);
                        return items.some(item => {
                            if (item.classList?.contains('media-bar-sidebar-settings-link') || item.classList?.contains('media-bar-usermenu-item') || item.classList?.contains('seasonal-sidebar-settings-link') || item.classList?.contains('seasonal-usermenu-item')) return false;
                            const href = (item.getAttribute('href') || item.querySelector('a')?.getAttribute('href') || '').toLowerCase();
                            const txt = (item.textContent || '').toLowerCase();
                            const action = (item.getAttribute('data-action') || '').toLowerCase();
                            return href.includes('mypreferences') || action.includes('mypreferences') || txt.includes('einstellungen') || txt.includes('settings') || item.classList.contains('btnLogout') || item.classList.contains('btnSettings');
                        });
                    });

                    if (muiUserMenu && muiUserMenu.tagName !== 'UL' && muiUserMenu.querySelector('ul')) {
                        muiUserMenu = muiUserMenu.querySelector('ul');
                    }

                    if (muiUserMenu && !muiUserMenu.querySelector('.seasonal-usermenu-item')) {
                        const li = document.createElement('li');
                        li.className = 'MuiButtonBase-root MuiMenuItem-root MuiMenuItem-gutters seasonal-usermenu-item';
                        li.setAttribute('role', 'menuitem');
                        li.setAttribute('tabindex', '-1');
                        li.style.cssText = 'display: flex !important; align-items: center !important; width: 100% !important; box-sizing: border-box !important; padding: 6px 16px !important; cursor: pointer !important; white-space: nowrap !important; min-height: 36px !important; margin: 0 !important;';

                        li.innerHTML = `
                            <div class="MuiListItemIcon-root" style="min-width: 36px !important; width: 36px !important; display: inline-flex !important; align-items: center !important; justify-content: flex-start !important; flex-shrink: 0 !important; margin-right: 0 !important;">
                                <img src="../Seasonals/Resources/assets/logo_SW.svg" style="width: 20px !important; height: 20px !important; object-fit: contain !important; vertical-align: middle !important; pointer-events: none !important; margin: 0 !important;" />
                            </div>
                            <div class="MuiListItemText-root" style="flex: 1 1 auto !important; margin: 0 !important; white-space: nowrap !important; overflow: hidden !important; text-overflow: ellipsis !important;">
                                <span class="MuiTypography-root MuiTypography-body1" style="white-space: nowrap !important; font-size: 1rem !important; line-height: 1.5 !important; color: inherit !important; display: block !important;">${t.title}</span>
                            </div>
                        `;

                        li.addEventListener('click', (e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            this.toggleSettingsPopup(li);
                        });

                        const mbUserItem = muiUserMenu.querySelector('.media-bar-usermenu-item');
                        const settingsItem = Array.from(muiUserMenu.children).find(el => {
                            if (el.classList?.contains('media-bar-sidebar-settings-link') || el.classList?.contains('media-bar-usermenu-item') || el.classList?.contains('seasonal-sidebar-settings-link') || el.classList?.contains('seasonal-usermenu-item')) return false;
                            const txt = (el.textContent || '').toLowerCase();
                            const href = (el.getAttribute('href') || el.querySelector('a')?.getAttribute('href') || '').toLowerCase();
                            const action = (el.getAttribute('data-action') || '').toLowerCase();
                            return href.includes('mypreferences') || action.includes('mypreferences') || txt.includes('settings') || txt.includes('einstellungen');
                        });

                        if (mbUserItem) {
                            if (mbUserItem.nextSibling) {
                                muiUserMenu.insertBefore(li, mbUserItem.nextSibling);
                            } else {
                                muiUserMenu.appendChild(li);
                            }
                        } else if (settingsItem) {
                            if (settingsItem.nextSibling) {
                                muiUserMenu.insertBefore(li, settingsItem.nextSibling);
                            } else {
                                muiUserMenu.appendChild(li);
                            }
                        } else {
                            muiUserMenu.appendChild(li);
                        }
                    }

                    // C) 10.11.x MyPreferences Menu Page (#myPreferencesMenuPage - upper vertical section)
                    const prefMenuSection = document.querySelector('#myPreferencesMenuPage:not(.hide) .verticalSection, .myPreferencesMenuPage:not(.hide) .verticalSection');
                    if (prefMenuSection && !prefMenuSection.querySelector('.seasonal-prefpage-link')) {
                        const link = document.createElement('a');
                        link.id = 'seasonalUserPrefsLink';
                        link.setAttribute('is', 'emby-linkbutton');
                        link.setAttribute('data-ripple', 'false');
                        link.href = '#';
                        link.className = 'listItem-border emby-button seasonal-prefpage-link';
                        link.style.display = 'block';
                        link.style.padding = '0';
                        link.style.margin = '0';

                        link.innerHTML = `
                            <div class="listItem" style="height: 53px; min-height: 53px; box-sizing: border-box;">
                                <img src="../Seasonals/Resources/assets/logo_SW.svg" class="listItemIcon listItemIcon-transparent" style="width: 24px; height: 24px; vertical-align: middle; pointer-events: none;" />
                                <div class="listItemBody">
                                    <div class="listItemBodyText">${t.title}</div>
                                </div>
                            </div>
                        `;

                        link.addEventListener('click', (e) => {
                            e.preventDefault();
                            this.toggleSettingsPopup(link);
                        });

                        const mbPrefLink = prefMenuSection.querySelector('.media-bar-prefpage-link');
                        if (mbPrefLink && mbPrefLink.nextSibling) {
                            prefMenuSection.insertBefore(link, mbPrefLink.nextSibling);
                        } else {
                            prefMenuSection.appendChild(link);
                        }
                    }
                }

                // 4. Ensure Media Bar settings button is ALWAYS immediately to the left of Seasonals settings button
                if (headerRight) {
                    const mbBtn = headerRight.querySelector('.media-bar-settings-button');
                    const seasBtn = headerRight.querySelector('.seasonal-settings-button');
                    if (mbBtn && seasBtn && mbBtn.nextElementSibling !== seasBtn) {
                        seasBtn.parentNode.insertBefore(mbBtn, seasBtn);
                    }
                }
            };

            let frame = 0;
            const observer = new MutationObserver(() => {
                // At most one pass per frame, plus one once the page has settled
                if (!frame) frame = requestAnimationFrame(() => { frame = 0; tryInject(); });
                clearTimeout(debounceTimer);
                debounceTimer = setTimeout(tryInject, 150);
            });

            const handleUserAvatarTrigger = (e) => {
                if (e.target && (e.target.closest('button, a, [role="button"], .mainDrawerButton, [class*="mainDrawerButton"], .barsMenuButton, .headerUserButton, [class*="headerUserButton"], .btnMyUser, [class*="btnMyUser"], [aria-label*="UserMenu"], [aria-label*="Profile"], [aria-label*="Profil"], [aria-label*="Benutzer"], [aria-controls="app-user-menu"], .headerUserButtonImage, [class*="headerUserButtonImage"], [class*="UserAvatar"], .MuiAvatar-root, .MuiAvatar-img'))) {
                    setTimeout(tryInject, 20);
                    setTimeout(tryInject, 100);
                    setTimeout(tryInject, 250);
                    setTimeout(tryInject, 500);
                }
            };

            this.resume = () => {
                observer.observe(document.body, {
                    childList: true,
                    subtree: true,
                    attributes: true,
                    attributeFilter: ['aria-hidden', 'class', 'style']
                });
                document.addEventListener('click', handleUserAvatarTrigger, true);
                document.addEventListener('touchstart', handleUserAvatarTrigger, { passive: true, capture: true });
                tryInject();
            };
            this.pause = () => {
                observer.disconnect();
                cancelAnimationFrame(frame);
                frame = 0;
                clearTimeout(debounceTimer);
                document.removeEventListener('click', handleUserAvatarTrigger, true);
                document.removeEventListener('touchstart', handleUserAvatarTrigger, true);
            };
            this.resume();
        },

        createPopup(anchorElement) {
            const existing = document.querySelector('.seasonal-settings-popup');
            if (existing) existing.remove();

            const existingOverlay = document.querySelector('.seasonal-modal-overlay');
            if (existingOverlay) existingOverlay.remove();

            // Only the Navbar header icon opens as a dropdown; ALL other buttons open as a centered modal!
            const isNavbarButton = anchorElement && anchorElement.classList.contains('seasonal-settings-button');
            const isModal = !isNavbarButton;

            let overlay = null;
            if (isModal) {
                overlay = document.createElement('div');
                overlay.className = 'seasonal-modal-overlay';
                document.body.appendChild(overlay);
            }

            const popup = document.createElement('div');
            popup.className = `seasonal-settings-popup dialog ${isModal ? 'seasonal-modal' : 'seasonal-dropdown'}`;

            if (!isModal) {
                const rect = anchorElement.getBoundingClientRect();
                let rightPos = window.innerWidth - rect.right;
                if (window.innerWidth < 450 || (window.innerWidth - rightPos) < 260) {
                    popup.style.right = '1rem';
                    popup.style.left = 'auto';
                } else {
                    popup.style.right = `${rightPos}px`;
                    popup.style.left = 'auto';
                }
                popup.style.top = `${rect.bottom + 10}px`;
            }

            const lang = getCurrentLocale();
            const t = CLIENT_MENU_TRANSLATIONS[lang] || CLIENT_MENU_TRANSLATIONS['en'];

            let enabledVal = true;
            const userPref = this.getSetting('enabled', null);
            if (userPref !== null) {
                enabledVal = userPref === 'true';
            } else {
                const isTvDevice = SeasonalsManager.isTv();
                if (isTvDevice && this.config && this.config.DisableForTvByDefault) {
                    enabledVal = false;
                }
            }
            const forcedThemeVal = this.getSetting('theme', 'auto');
            const menuLocationVal = this.getSetting('menuLocation', this.config.ClientMenuLocation || this.config.clientMenuLocation || "Navbar");
            const menuLocationMobileVal = this.getSetting('menuLocationMobile', this.config.ClientMenuLocationMobile || this.config.clientMenuLocationMobile || "Sidebar");
            const userPlayDurationPref = this.getSetting('playDuration', null);
            const serverPlayDuration = (this.config && (this.config.PlayDurationSeconds !== undefined ? this.config.PlayDurationSeconds : this.config.playDurationSeconds)) || 0;
            const performanceVal = this.getSetting('performanceMode', this.config?.PerformanceMode || 'Auto');
            const playDurationVal = userPlayDurationPref !== null ? userPlayDurationPref : '';
            const playDurationPlaceholder = userPlayDurationPref !== null ? '' : `${serverPlayDuration} (${t.groupGeneral || 'Server'})`;

            let html = `
            <div class="seasonal-settings-header">
                <img src="../Seasonals/Resources/assets/logo_SW.svg" draggable="false" class="seasonal-settings-logo" />
                <h3 class="seasonal-settings-title">${t.title}</h3>
            </div>
            
            <div class="seasonal-client-tabs">
                <button type="button" class="seasonal-client-tab active" tabindex="0" data-tab="seasonal-client-tab-general">
                    <svg style="width: 18px; height: 18px; fill: currentColor; flex-shrink: 0;" viewBox="0 0 24 24"><path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z"/></svg>
                    <span>${t.groupGeneral}</span>
                </button>
                <button type="button" class="seasonal-client-tab" tabindex="0" data-tab="seasonal-client-tab-themes">
                    <svg style="width: 18px; height: 18px; fill: currentColor; flex-shrink: 0;" viewBox="0 0 24 24"><path d="M12 22C6.49 22 2 17.51 2 12S6.49 2 12 2s10 4.04 10 9c0 3.31-2.69 6-6 6h-1.77c-.28 0-.5.22-.5.5 0 .12.05.23.13.33.41.47.64 1.06.64 1.67 0 1.38-1.12 2.5-2.5 2.5zm0-18c-4.41 0-8 3.59-8 8s3.59 8 8 8c.28 0 .5-.22.5-.5 0-.16-.08-.28-.14-.35-.41-.46-.63-1.05-.63-1.65 0-1.38 1.12-2.5 2.5-2.5H16c2.21 0 4-1.79 4-4 0-3.86-3.59-7-8-7z"/><circle cx="6.5" cy="11.5" r="1.5"/><circle cx="9.5" cy="7.5" r="1.5"/><circle cx="14.5" cy="7.5" r="1.5"/><circle cx="17.5" cy="11.5" r="1.5"/></svg>
                    <span>${t.groupThemes}</span>
                </button>
            </div>
            
            <div class="seasonal-settings-body">
                <!-- GENERAL TAB -->
                <div id="seasonal-client-tab-general" class="seasonal-client-tab-content">
                    <div class="seasonal-toggle-container">
                        <div class="seasonal-toggle-info">
                            <span class="seasonal-toggle-label">${t.enabledLabel}</span>
                            <span class="seasonal-toggle-desc">${t.enabledDesc}</span>
                        </div>
                        <label class="seasonal-switch" tabindex="0">
                            <input id="seasonal-enable-toggle" type="checkbox" ${enabledVal ? 'checked' : ''} />
                            <span class="seasonal-slider"></span>
                        </label>
                    </div>
                    
                    <div class="seasonal-select-container">
                        <div class="seasonal-select-info">
                            <span class="seasonal-select-label">${t.clientMenuLocationLabel}</span>
                            <span class="seasonal-select-desc">${t.clientMenuLocationDesc}</span>
                        </div>
                        <select id="seasonal-menu-location-select" class="seasonal-select" tabindex="0">
                            <option value="Navbar" ${menuLocationVal === 'Navbar' ? 'selected' : ''}>${t.optionMenuLocationNavbar || 'Navbar'}</option>
                            <option value="Sidebar" ${menuLocationVal === 'Sidebar' ? 'selected' : ''}>${t.optionMenuLocationSidebar || 'Sidebar'}</option>
                            <option value="UserMenu" ${menuLocationVal === 'UserMenu' ? 'selected' : ''}>${t.optionMenuLocationUserMenu || 'User Menu'}</option>
                            <option value="Navbar+Sidebar" ${menuLocationVal === 'Navbar+Sidebar' ? 'selected' : ''}>Navbar + Sidebar</option>
                            <option value="Navbar+UserMenu" ${menuLocationVal === 'Navbar+UserMenu' ? 'selected' : ''}>Navbar + User Menu</option>
                            <option value="All" ${menuLocationVal === 'All' || menuLocationVal === 'Both' ? 'selected' : ''}>${t.optionMenuLocationAll || 'All Locations (Everywhere)'}</option>
                        </select>
                    </div>
                    
                    <div class="seasonal-select-container">
                        <div class="seasonal-select-info">
                            <span class="seasonal-select-label">${t.clientMenuLocationMobileLabel}</span>
                            <span class="seasonal-select-desc">${t.clientMenuLocationMobileDesc}</span>
                        </div>
                        <select id="seasonal-menu-location-mobile-select" class="seasonal-select" tabindex="0">
                            <option value="Navbar" ${menuLocationMobileVal === 'Navbar' ? 'selected' : ''}>${t.optionMenuLocationNavbar || 'Navbar'}</option>
                            <option value="Sidebar" ${menuLocationMobileVal === 'Sidebar' ? 'selected' : ''}>${t.optionMenuLocationSidebar || 'Sidebar'}</option>
                            <option value="UserMenu" ${menuLocationMobileVal === 'UserMenu' ? 'selected' : ''}>${t.optionMenuLocationUserMenu || 'User Menu'}</option>
                            <option value="Navbar+Sidebar" ${menuLocationMobileVal === 'Navbar+Sidebar' ? 'selected' : ''}>Navbar + Sidebar</option>
                            <option value="Navbar+UserMenu" ${menuLocationMobileVal === 'Navbar+UserMenu' ? 'selected' : ''}>Navbar + User Menu</option>
                            <option value="All" ${menuLocationMobileVal === 'All' || menuLocationMobileVal === 'Both' ? 'selected' : ''}>${t.optionMenuLocationAll || 'All Locations (Everywhere)'}</option>
                        </select>
                    </div>

                    <div class="seasonal-select-container">
                        <div class="seasonal-select-info">
                            <span class="seasonal-select-label">${t.performanceLabel}</span>
                            <span class="seasonal-select-desc">${t.performanceDesc}</span>
                        </div>
                        <select id="seasonal-performance-select" class="seasonal-select" tabindex="0">
                            ${['Auto', 'High', 'Low'].map(m => `<option value="${m}" ${performanceVal === m ? 'selected' : ''}>${t[`performance${m}`]}</option>`).join('')}
                        </select>
                    </div>

                    <div class="seasonal-input-container">
                        <div class="seasonal-input-info">
                            <span class="seasonal-input-label">${t.playDurationLabel}</span>
                            <span class="seasonal-input-desc">${t.playDurationDesc}</span>
                        </div>
                        <input id="seasonal-play-duration-input" type="number" min="0" step="1" class="seasonal-input" tabindex="0" value="${playDurationVal}" placeholder="${playDurationPlaceholder}" />
                    </div>
                </div>
                
                <!-- THEMES TAB -->
                <div id="seasonal-client-tab-themes" class="seasonal-client-tab-content" style="display: none;">
                    <div class="seasonal-select-container">
                        <div class="seasonal-select-info">
                            <span class="seasonal-select-label">${t.themeSelectLabel}</span>
                            <span class="seasonal-select-desc">${t.themeSelectDesc}</span>
                        </div>
                        <select id="seasonal-theme-select" class="seasonal-select" tabindex="0">
                            <option value="auto" ${forcedThemeVal === 'auto' ? 'selected' : ''}>Server-Side / Automated</option>
                        </select>
                    </div>
                </div>
            </div>
            
            <div class="seasonal-settings-buttons">
                <button type="button" class="seasonal-btn seasonal-btn-cancel" id="seasonal-settings-reset" tabindex="0" title="${t.resetTitle}">
                    <span>${t.resetBtn}</span>
                </button>
                <button type="button" class="seasonal-btn seasonal-btn-submit" id="seasonal-settings-save" tabindex="0">
                    <span>${t.saveBtn}</span>
                </button>
            </div>
            <div class="seasonal-settings-footer">
                <span id="mb-settings-version">Version ${STATE.jellyfinData.pluginVersion || 'N/A'}</span>
                <a href="https://github.com/LudoMinecraft/Jellyfin-Seasonals" target="_blank" rel="noopener noreferrer" class="seasonal-github-link">
                    <svg style="width:14px; height:14px; fill:currentColor;" viewBox="0 0 24 24"><path d="M12 2A10 10 0 0 0 2 12c0 4.42 2.87 8.17 6.84 9.5.5.08.66-.23.66-.5v-1.69c-2.77.6-3.36-1.34-3.36-1.34-.46-1.16-1.11-1.47-1.11-1.47-.9-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.9 1.52 2.34 1.07 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.92 0-1.11.38-2 1.03-2.71-.1-.25-.45-1.29.1-2.64 0 0 .84-.27 2.75 1.02.79-.22 1.65-.33 2.5-.33.85 0 1.71.11 2.5.33 1.91-1.29 2.75-1.02 2.75-1.02.55 1.35.2 2.39.1 2.64.65.71 1.03 1.6 1.03 2.71 0 3.82-2.34 4.66-4.57 4.91.36.31.69.92.69 1.85V21c0 .27.16.59.67.5C19.14 20.16 22 16.42 22 12A10 10 0 0 0 12 2z"/></svg>
                    <span>GitHub</span>
                </a>
            </div>
            `;

            popup.innerHTML = html;

            // Populate forced themes list
            const themeSelect = popup.querySelector('#seasonal-theme-select');
            THEMES.forEach(key => {
                const option = document.createElement('option');
                option.value = key;
                option.textContent = key.charAt(0).toUpperCase() + key.slice(1);
                if (key === forcedThemeVal) option.selected = true;
                themeSelect.appendChild(option);
            });

            // Close button
            const closeBtn = document.createElement('button');
            closeBtn.type = 'button';
            closeBtn.className = 'seasonal-settings-close-button';
            closeBtn.tabIndex = 0;
            closeBtn.setAttribute('aria-label', 'Close');
            closeBtn.innerHTML = '<svg style="width: 16px; height: 16px; fill: currentColor;" viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12 19 6.41z"/></svg>';

            const keydownCloseHandler = (e) => {
                if (e.key === 'Escape' || e.key === 'Back' || e.key === 'GoBack' || e.keyCode === 27 || e.keyCode === 10009 || e.keyCode === 461) {
                    closePopupFunc();
                    e.preventDefault();
                    e.stopPropagation();
                }
            };

            const closePopupFunc = () => {
                popup.remove();
                if (overlay) overlay.remove();
                document.removeEventListener('click', closeHandler);
                document.removeEventListener('focusin', popupFocusListener);
                document.removeEventListener('keydown', keydownCloseHandler);
                if (anchorElement && typeof anchorElement.focus === 'function') {
                    anchorElement.focus();
                }
            };

            const popupFocusListener = (e) => {
                if (!isModal && document.body.contains(popup) && !popup.contains(e.target) && e.target !== anchorElement && (!anchorElement || !anchorElement.contains(e.target))) {
                    closePopupFunc();
                }
            };
            setTimeout(() => {
                document.addEventListener('focusin', popupFocusListener);
            }, 150);

            closeBtn.addEventListener('click', closePopupFunc);
            popup.appendChild(closeBtn);

            // Add switch toggle keydown support for Enter / Space
            popup.querySelectorAll('.seasonal-switch').forEach(sw => {
                sw.addEventListener('keydown', (e) => {
                    if (e.key === 'Enter' || e.key === ' ' || e.keyCode === 13 || e.keyCode === 32) {
                        e.preventDefault();
                        e.stopPropagation();
                        const chk = sw.querySelector('input[type="checkbox"]');
                        if (chk) {
                            chk.checked = !chk.checked;
                            chk.dispatchEvent(new Event('change', { bubbles: true }));
                        }
                    }
                });
            });

            // TV Mode D-pad Navigation Engine
            const isTvDevice = window.browser && window.browser.tv;
            const isTvLayout = window.layoutManager && window.layoutManager.tv;
            const hasTvClass = document.documentElement.classList.contains('layout-tv') || document.body.classList.contains('layout-tv');
            const isTvMode = isTvDevice || isTvLayout || hasTvClass;

            if (isTvMode) {
                popup.classList.add('seasonal-tv-mode');

                setTimeout(() => {
                    const activeTab = popup.querySelector('.seasonal-client-tab.active');
                    if (activeTab) activeTab.focus();
                }, 50);

                popup.addEventListener('keydown', (e) => {
                    const active = document.activeElement;
                    if (!active || !popup.contains(active)) return;

                    const activeTabContent = popup.querySelector('.seasonal-client-tab-content:not([style*="display: none"])');
                    const focusableInTab = activeTabContent ? Array.from(activeTabContent.querySelectorAll('.seasonal-switch, .seasonal-select, select, input, button')).filter(el => {
                        const style = window.getComputedStyle(el);
                        return el.offsetWidth > 0 && el.offsetHeight > 0 && style.display !== 'none' && style.visibility !== 'hidden';
                    }) : [];

                    const tabButtons = Array.from(popup.querySelectorAll('.seasonal-client-tab'));
                    const actionButtons = Array.from(popup.querySelectorAll('.seasonal-settings-buttons button, .seasonal-settings-close-button'));

                    if (active.classList.contains('seasonal-client-tab')) {
                        const idx = tabButtons.indexOf(active);
                        if (e.key === 'ArrowRight' && idx < tabButtons.length - 1) {
                            tabButtons[idx + 1].focus();
                            tabButtons[idx + 1].click();
                            e.preventDefault();
                            e.stopPropagation();
                        } else if (e.key === 'ArrowLeft' && idx > 0) {
                            tabButtons[idx - 1].focus();
                            tabButtons[idx - 1].click();
                            e.preventDefault();
                            e.stopPropagation();
                        } else if ((e.key === 'ArrowLeft' && idx === 0) || e.key === 'ArrowUp') {
                            closePopupFunc();
                            e.preventDefault();
                            e.stopPropagation();
                        } else if (e.key === 'Enter' || e.key === ' ' || e.keyCode === 13 || e.keyCode === 32) {
                            active.click();
                            if (focusableInTab.length > 0) {
                                focusableInTab[0].focus();
                                e.preventDefault();
                                e.stopPropagation();
                            }
                        } else if (e.key === 'ArrowDown') {
                            if (focusableInTab.length > 0) {
                                focusableInTab[0].focus();
                                e.preventDefault();
                                e.stopPropagation();
                            } else if (actionButtons.length > 0) {
                                actionButtons[0].focus();
                                e.preventDefault();
                                e.stopPropagation();
                            }
                        }
                    } else if (focusableInTab.includes(active)) {
                        const idx = focusableInTab.indexOf(active);

                        if (active.tagName === 'SELECT' || active.classList.contains('seasonal-select')) {
                            if (e.key === 'Enter' || e.key === ' ' || e.keyCode === 13 || e.keyCode === 32) {
                                try {
                                    if (typeof active.showPicker === 'function') {
                                        active.showPicker();
                                        e.preventDefault();
                                        e.stopPropagation();
                                        return;
                                    }
                                } catch (err) { }
                            }
                        }

                        if (e.key === 'ArrowDown') {
                            if (idx < focusableInTab.length - 1) {
                                focusableInTab[idx + 1].focus();
                                e.preventDefault();
                                e.stopPropagation();
                            } else if (actionButtons.length > 0) {
                                actionButtons[0].focus();
                                e.preventDefault();
                                e.stopPropagation();
                            }
                        } else if (e.key === 'ArrowUp') {
                            if (idx > 0) {
                                focusableInTab[idx - 1].focus();
                                e.preventDefault();
                                e.stopPropagation();
                            } else {
                                const currentTabBtn = popup.querySelector('.seasonal-client-tab.active');
                                if (currentTabBtn) currentTabBtn.focus();
                                e.preventDefault();
                                e.stopPropagation();
                            }
                        }
                    } else if (actionButtons.includes(active)) {
                        const idx = actionButtons.indexOf(active);
                        if (e.key === 'ArrowRight' && idx < actionButtons.length - 1) {
                            actionButtons[idx + 1].focus();
                            e.preventDefault();
                            e.stopPropagation();
                        } else if (e.key === 'ArrowLeft' && idx > 0) {
                            actionButtons[idx - 1].focus();
                            e.preventDefault();
                            e.stopPropagation();
                        } else if (e.key === 'ArrowUp') {
                            const currentTabBtn = popup.querySelector('.seasonal-client-tab.active');
                            if (currentTabBtn) currentTabBtn.focus();
                            e.preventDefault();
                            e.stopPropagation();
                        } else if (e.key === 'ArrowDown') {
                            closePopupFunc();
                        }
                    }
                });
            }

            popup.addEventListener('click', (e) => { e.stopPropagation(); });

            // Client tabs switching
            const tabButtons = popup.querySelectorAll('.seasonal-client-tab');
            tabButtons.forEach(tBtn => {
                tBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    tabButtons.forEach(b => b.classList.remove('active'));
                    tBtn.classList.add('active');

                    popup.querySelectorAll('.seasonal-client-tab-content').forEach(c => c.style.display = 'none');
                    const targetId = tBtn.getAttribute('data-tab');
                    const targetContent = popup.querySelector(`#${targetId}`);
                    if (targetContent) {
                        targetContent.style.display = 'flex';
                    }
                });
            });

            // Save & reload
            popup.querySelector('#seasonal-settings-save').addEventListener('click', () => {
                const enabled = popup.querySelector('#seasonal-enable-toggle').checked;
                const menuLoc = popup.querySelector('#seasonal-menu-location-select').value;
                const menuLocMobile = popup.querySelector('#seasonal-menu-location-mobile-select').value;
                const theme = popup.querySelector('#seasonal-theme-select').value;
                const durationInput = popup.querySelector('#seasonal-play-duration-input');
                const durationVal = durationInput ? durationInput.value.trim() : '';

                this.setSetting('enabled', enabled ? 'true' : 'false');
                this.setSetting('menuLocation', menuLoc);
                this.setSetting('menuLocationMobile', menuLocMobile);
                this.setSetting('theme', theme);
                this.setSetting('performanceMode', popup.querySelector('#seasonal-performance-select').value);
                if (durationVal === '') {
                    localStorage.removeItem('seasonals-playDuration');
                } else {
                    const parsed = Math.max(0, parseInt(durationVal, 10) || 0);
                    this.setSetting('playDuration', parsed.toString());
                }

                location.reload();
            });

            // Reset settings
            popup.querySelector('#seasonal-settings-reset').addEventListener('click', () => {
                if (confirm(t.confirmReset)) {
                    Object.keys(localStorage).forEach(key => {
                        if (key.startsWith('seasonals-')) {
                            localStorage.removeItem(key);
                        }
                    });
                    location.reload();
                }
            });

            // Click outside to close
            const closeHandler = (e) => {
                if (!isModal && !popup.contains(e.target) && e.target !== anchorElement && !anchorElement.contains(e.target)) {
                    closePopupFunc();
                }
            };
            setTimeout(() => {
                document.addEventListener('click', closeHandler);
                document.addEventListener('keydown', keydownCloseHandler);
            }, 100);

            if (overlay) {
                overlay.addEventListener('click', () => {
                    closePopupFunc();
                });
            }

            document.body.appendChild(popup);
        },

        toggleSettingsPopup(anchorElement) {
            const existing = document.querySelector('.seasonal-settings-popup');
            if (existing) {
                existing.remove();
                const overlay = document.querySelector('.seasonal-modal-overlay');
                if (overlay) overlay.remove();
            } else {
                this.createPopup(anchorElement);
            }
        }
    };


    const SeasonalsManager = {
        config: null,
        theme: null,
        running: null,
        playing: false,
        slow: false,
        battery: null,

        async init() {
            // Fetch Config
            try {
                const response = await fetch('../Seasonals/Config');
                if (response.ok) {
                    this.config = await response.json();

                    if (this.config.IsEnabled === false) {
                        console.log('🎉 Seasonals: Plugin is disabled globally.');
                        return;
                    }

                    console.log('🎉 Seasonals: Seasonals Config loaded:', this.config);
                }
            } catch (error) {
                console.error('🎉 Seasonals: Error fetching Seasonals config:', error);
            }

            // Initialize Settings UI
            SeasonalSettingsManager.init(this.config);
            this.watchPage();

            // User Preference Check
            let isEnabled = true;
            const userPref = SeasonalSettingsManager.getSetting('enabled', null);
            if (userPref !== null) {
                isEnabled = userPref === 'true';
            } else {
                const isTvDevice = this.isTv();
                if (isTvDevice && this.config && this.config.DisableForTvByDefault) {
                    isEnabled = false;
                    console.log('🎉 Seasonals: Disabled by default for TV display mode.');
                }
            }

            if (!isEnabled) {
                console.log('🎉 Seasonals: Disabled by user preference or default TV settings.');
                return;
            }

            // Determine Theme
            const themeName = this.selectTheme();
            console.log(`🎉 Seasonals: Selected theme: ${themeName}`);

            if (!themeName || themeName === 'none') {
                return;
            }

            if (!THEMES.includes(themeName)) {
                console.error(`🎉 Seasonals: Theme "${themeName}" not found.`);
                return;
            }

            // Chromium over HTTPS only; elsewhere getQuality() falls back to "is it a phone?"
            this.battery = await navigator.getBattery?.().catch(() => null);
            this.battery?.addEventListener('chargingchange', () => this.restart());

            this.theme = themeName;
            this.refresh();
            this.scheduleThemeStop();
        },

        // MARK: Playback guard
        // While a film plays nothing of this plugin runs: no canvas, no WebGL context, no frame loop, no timer.
        // All that is left is an observer that waits for the player to be removed from the page.
        watchPage() {
            this.pageObserver = new MutationObserver(() => this.refresh());
            this.pageObserver.observe(document.body, { childList: true, attributes: true, attributeFilter: ['class'] });
            document.addEventListener('viewshow', () => this.refresh());
            window.addEventListener('hashchange', () => this.refresh());
            window.addEventListener('popstate', () => this.refresh());
            window.navigation?.addEventListener('currententrychange', () => this.refresh());
            this.refresh();
        },

        refresh() {
            const player = document.querySelector('.videoPlayerContainer, .youtubePlayerContainer');
            const route = /^#!?\/video/.test(window.location.hash); // the player page opens before its <video> exists
            const playing = route || (!!player && !player.classList.contains('hide'));

            if (player !== this.player || playing !== this.playing) {
                this.player = player;
                this.pageObserver.disconnect();
                // Jellyfin toggles body classes on every mouse move over a film, so stop listening to them then
                this.pageObserver.observe(document.body, playing
                    ? { childList: true }
                    : { childList: true, attributes: true, attributeFilter: ['class'] });
                if (player) this.pageObserver.observe(player, { attributes: true, attributeFilter: ['class'] });
            }
            if (playing !== this.playing) {
                this.playing = playing;
                document.body.classList.toggle('seasonals-playing', playing);
                if (playing) SeasonalSettingsManager.pause(); else SeasonalSettingsManager.resume();
            }

            // The player is gone but the address has not changed yet. Not every browser reports that change, so look again.
            clearTimeout(this.recheck);
            if (route && !player) this.recheck = setTimeout(() => this.refresh(), 1000);

            const hidden = playing
                || document.body.classList.contains('dashboardDocument')
                || window.location.hash.includes('mypreferences');
            if (hidden) this.stopTheme(); else if (this.theme) this.startTheme();
        },

        startTheme() {
            if (this.running || this.loading) return;

            if (!window.SeasonalsEngine) {
                this.loading = true;
                const script = document.createElement('script');
                script.src = `${RESOURCES}engine.js?v=${PLUGIN_VERSION}`;
                script.onload = () => { this.loading = false; this.refresh(); }; // a film may have started meanwhile
                script.onerror = () => console.error('🎉 Seasonals: Failed to load the animation engine.');
                document.head.appendChild(script);
                return;
            }

            try {
                const mode = this.getQuality();
                this.quality = mode.quality;
                this.running = window.SeasonalsEngine.start({ theme: this.theme, config: this.config, base: RESOURCES, ...mode });
            } catch (e) {
                console.warn('🎉 Seasonals: Animations need WebGL 2, which this device does not offer.', e);
            }
            if (!this.running) this.theme = null; // disabled by the admin or unsupported: do not try again
        },

        stopTheme() {
            this.running?.stop();
            this.running = null;
        },

        restart() {
            if (!this.running || this.getQuality().quality === this.quality) return;
            this.stopTheme();
            this.refresh();
        },

        // MARK: Performance mode
        getQuality() {
            const mode = SeasonalSettingsManager.getSetting('performanceMode', this.config?.PerformanceMode || 'Auto');
            if (mode === 'High' || mode === 'Low') return { quality: mode.toLowerCase() };

            const onBattery = this.battery ? !this.battery.charging : /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
            const weak = navigator.deviceMemory <= 4 || navigator.hardwareConcurrency <= 4 || this.isTv();
            return {
                quality: this.slow || onBattery || weak || navigator.connection?.saveData ? 'low' : 'high',
                still: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
                onSlow: () => {
                    console.log('🎉 Seasonals: Frame rate too low, switching to low performance mode.');
                    this.slow = true;
                    this.restart();
                }
            };
        },

        getPlayDuration() {
            const userPref = SeasonalSettingsManager.getSetting('playDuration', null);
            if (userPref !== null && userPref !== '') {
                const parsed = parseInt(userPref, 10);
                return isNaN(parsed) || parsed < 0 ? 0 : parsed;
            }
            if (this.config) {
                const serverVal = this.config.PlayDurationSeconds !== undefined
                    ? this.config.PlayDurationSeconds
                    : this.config.playDurationSeconds;
                const parsed = parseInt(serverVal, 10);
                return isNaN(parsed) || parsed < 0 ? 0 : parsed;
            }
            return 0;
        },

        scheduleThemeStop() {
            const duration = this.getPlayDuration();
            if (duration > 0) {
                console.log(`🎉 Seasonals: Play duration set to ${duration} second(s). Effect will stop automatically.`);
                setTimeout(() => {
                    this.theme = null;
                    if (!this.running) return;
                    this.running.host.classList.remove('seasonals-on'); // fades out in CSS
                    setTimeout(() => this.stopTheme(), 1500);
                }, duration * 1000);
            }
        },

        isTv() {
            if (document.body && (
                document.body.classList.contains('layout-tv') ||
                document.body.classList.contains('layout-tv-self') ||
                document.body.classList.contains('tv-layout')
            )) {
                return true;
            }
            if (window.layoutManager && (window.layoutManager.tv === true || window.layoutManager.isTv === true)) {
                return true;
            }
            if (navigator.userAgent && /SmartTV|NetCast|WebOS|Web0S|Tizen|GoogleTV|AppleTV|HbbTV|CastCS|Roku|Vizio|SonyDTV|AndroidTV|Xbox|PlayStation/i.test(navigator.userAgent)) {
                return true;
            }
            return false;
        },

        selectTheme() {
            // Check local override
            const forcedTheme = SeasonalSettingsManager.getSetting('theme', 'auto');
            if (forcedTheme !== 'auto') {
                console.log(`🎉 Seasonals: User forced theme: ${forcedTheme}`);
                return forcedTheme;
            }

            const automate = (this.config && this.config.AutomateSeasonSelection !== undefined) ? this.config.AutomateSeasonSelection : true;
            const defaultTheme = (this.config && this.config.SelectedSeason) ? this.config.SelectedSeason : 'none';

            if (!automate) {
                return defaultTheme;
            }

            return this.determineCurrentThemeDate();
        },

        determineCurrentThemeDate() {
            var rules = [];
            try {
                const rulesStr = (this.config && this.config.SeasonalRules) ? this.config.SeasonalRules : "[]";
                rules = JSON.parse(rulesStr);
                if (!Array.isArray(rules)) {
                    rules = [];
                }
            } catch (e) {
                console.error("🎉 Seasonals: Error parsing SeasonalRules", e);
            }

            if (rules.length === 0) {
                // Fallback to empty/none if no rules are defined (though default should exist)
                console.log("🎉 Seasonals: No auto-selection rules found.");
                return 'none';
            }

            const date = new Date();
            const month = date.getMonth() + 1;  // 1-12
            const day = date.getDate();     // 1-31

            for (var i = 0; i < rules.length; i++) {
                var rule = rules[i];
                if (this.isDateInRange(day, month, rule.StartDay, rule.StartMonth, rule.EndDay, rule.EndMonth)) {
                    console.log(`🎉 Seasonals: Match found for rule "${rule.Name}" (${rule.Theme})`);
                    return rule.Theme;
                }
            }

            return 'none'; // No rule matched
        },

        isDateInRange: function (day, month, startDay, startMonth, endDay, endMonth) {
            if (startMonth > endMonth) {
                // Wrapping year (e.g. Dec to Jan)
                return this.isDateAfterOrEqual(day, month, startDay, startMonth) ||
                    this.isDateBeforeOrEqual(day, month, endDay, endMonth);
            } else {
                // Normal range
                return this.isDateAfterOrEqual(day, month, startDay, startMonth) &&
                    this.isDateBeforeOrEqual(day, month, endDay, endMonth);
            }
        },

        isDateAfterOrEqual: function (day, month, targetDay, targetMonth) {
            if (month > targetMonth) return true;
            if (month === targetMonth && day >= targetDay) return true;
            return false;
        },

        isDateBeforeOrEqual: function (day, month, targetDay, targetMonth) {
            if (month < targetMonth) return true;
            if (month === targetMonth && day <= targetDay) return true;
            return false;
        }
    };

    SeasonalsManager.init();
})();
