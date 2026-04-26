// ==UserScript==
// @name         Willhaben Search Button Adder
// @namespace    http://tampermonkey.net/
// @version      2.3
// @description  Adds an action button to each search item on Willhaben marketplace
// @author       You
// @match        https://www.willhaben.at/iad/searchagent/alert*
// @match        https://www.willhaben.at/iad/kaufen-und-verkaufen/*
// @match        https://www.willhaben.at/iad/myprofile/myfindings*
// @grant        GM_addStyle
// @grant        GM_notification
// @run-at       document-end
// ==/UserScript==

(function() {
    'use strict';

    GM_addStyle(`
        .willbay-action-button {
            background-color: transparent;
            color: #0066cc;
            border: 1px solid #0066cc;
            padding: 8px 16px;
            border-radius: 4px;
            cursor: pointer;
            font-size: 13px;
            font-weight: 500;
            margin: 0;
            transition: all 0.2s ease;
            white-space: nowrap;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Helvetica Neue", sans-serif;
            display: inline-flex;
            align-items: center;
            gap: 6px;
            position: relative;
            z-index: 10;
            pointer-events: auto;
        }

        .willbay-action-button:hover {
            background-color: #f0f7ff;
            border-color: #0052a3;
        }

        .willbay-action-button:active {
            background-color: #e6f0ff;
        }

        .willbay-button-container {
            display: inline-flex;
            align-items: center;
            gap: 8px;
            margin: 0;
            padding: 0;
            position: relative;
            z-index: 10;
        }

        .willbay-detail-price-wrapper {
            display: flex;
            align-items: center;
            flex-wrap: wrap;
            gap: 8px;
            width: 100%;
        }

        .willbay-detail-price-wrapper .willbay-button-container {
            margin-left: auto;
        }
    `);

    // ── Detect page type ──────────────────────────────────────────────────────

    const isMyFindings = window.location.pathname.includes('/myprofile/myfindings');
    // Any single-item detail page: /kaufen-und-verkaufen/d/<anything>
    const isDetailPage = /\/kaufen-und-verkaufen\/d\/.+/.test(window.location.pathname);

    // ── Detail page: inject button to the right of the price ─────────────────

    function addButtonToDetailPage() {
        if (document.querySelector('.willbay-action-button')) return true;

        // Extract title from URL slug
        let itemTitle = '';
        const slugMatch = window.location.pathname.match(/\/d\/([^/?#]+)/);
        if (slugMatch) {
            itemTitle = slugMatch[1]
                .replace(/-\d+$/, '')   // strip trailing numeric ID
                .replace(/-/g, ' ')
                .trim();
        }
        if (!itemTitle) {
            const h1 = document.querySelector('h1');
            if (h1) itemTitle = h1.textContent.trim();
        }
        if (!itemTitle) itemTitle = 'item';

        // Find price element — broad set of fallbacks
        const priceEl =
            document.querySelector('[data-testid="contact-box-price-box-price-value"]') ||
            document.querySelector('[data-testid*="price"]') ||
            document.querySelector('[data-testid*="Price"]') ||
            document.querySelector('[class*="price"]:not(script):not(style)') ||
            document.querySelector('[class*="Price"]:not(script):not(style)') ||
            document.querySelector('[class*="preis"]:not(script):not(style)');

        if (!priceEl) {
            console.warn('Willbay: price element not found on detail page, retrying...');
            return false;
        }

        const parent = priceEl.parentElement;
        if (!parent) return false;

        // Avoid double-wrapping
        if (parent.classList.contains('willbay-detail-price-wrapper')) return true;

        const wrapper = document.createElement('div');
        wrapper.className = 'willbay-detail-price-wrapper';

        parent.insertBefore(wrapper, priceEl);
        wrapper.appendChild(priceEl);
        wrapper.appendChild(buildButton(itemTitle));

        console.log('Willbay: detail page button added for:', itemTitle);
        return true;
    }

    // ── Shared: build eBay button ─────────────────────────────────────────────

    function buildButton(itemTitle) {
        const buttonContainer = document.createElement('div');
        buttonContainer.className = 'willbay-button-container';

        const button = document.createElement('button');
        button.className = 'willbay-action-button';
        button.textContent = 'ebay';

        button.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            const searchTerm = encodeURIComponent(itemTitle);
            const ebayUrl = 'https://www.ebay.de/sch/i.html?_fsrp=1&_from=R40&_nkw=' + searchTerm + '&_sacat=0&LH_Sold=1&rt=nc&LH_ItemCondition=3%7C4%7C10';
            window.open(ebayUrl, '_blank');
            console.log('Opening eBay search for:', itemTitle);
        });

        buttonContainer.appendChild(button);
        return buttonContainer;
    }

    // ── Card items: add button ────────────────────────────────────────────────

    function addButtonToItem(itemElement) {
        if (itemElement.querySelector('.willbay-action-button')) return;

        const buttonContainer = document.createElement('div');
        buttonContainer.className = 'willbay-button-container';

        const button = document.createElement('button');
        button.className = 'willbay-action-button';
        button.textContent = 'ebay';

        button.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();

            let itemTitle = '';
            const itemLink = itemElement.querySelector('a[href*="/kaufen-und-verkaufen/d/"]');
            if (itemLink) {
                const slugMatch = itemLink.href.match(/\/d\/([^/?#]+)/);
                if (slugMatch) {
                    itemTitle = slugMatch[1]
                        .replace(/-\d+$/, '')
                        .replace(/-/g, ' ')
                        .trim();
                }
            }
            if (!itemTitle) {
                const titleEl = itemElement.querySelector('h3, h2, [class*="title"]');
                if (titleEl) itemTitle = titleEl.textContent.trim();
            }
            if (!itemTitle) itemTitle = 'item';

            const searchTerm = encodeURIComponent(itemTitle);
            const ebayUrl = 'https://www.ebay.de/sch/i.html?_fsrp=1&_from=R40&_nkw=' + searchTerm + '&_sacat=0&LH_Sold=1&rt=nc&LH_ItemCondition=3%7C4%7C10';
            window.open(ebayUrl, '_blank');
            console.log('Opening eBay search for:', itemTitle);
        });

        buttonContainer.appendChild(button);

        if (isMyFindings) {
            const titleAnchor = itemElement.querySelector('a[tabindex="0"].sc-7cc2801c-2');
            const anchor = titleAnchor || itemElement.querySelector('a[tabindex="0"]');
            if (anchor && anchor.parentElement) {
                anchor.parentElement.insertBefore(buttonContainer, anchor.nextSibling);
                anchor.parentElement.style.display = "flex";
                anchor.parentElement.style.flexDirection = "column";
                anchor.parentElement.style.alignItems = "flex-start";
            } else {
                itemElement.appendChild(buttonContainer);
            }
        } else {
            const titleElement = itemElement.querySelector('h3, h2, [class*="title"]');
            if (titleElement && titleElement.parentElement) {
                titleElement.parentElement.insertBefore(buttonContainer, titleElement.nextSibling);
            } else {
                const firstChild = itemElement.querySelector(':scope > div');
                if (firstChild) {
                    firstChild.insertBefore(buttonContainer, firstChild.firstChild);
                } else {
                    itemElement.insertBefore(buttonContainer, itemElement.firstChild);
                }
            }
        }
    }

    // ── Process search/alert/myfindings items ─────────────────────────────────

    function processSearchItems() {
        if (isDetailPage) return;

        if (isMyFindings) {
            const allLinks = document.querySelectorAll('a[href*="/iad/object?adId="]');
            if (allLinks.length === 0) {
                console.warn('Willbay: No myfindings links found. Retrying...');
                setTimeout(processSearchItems, 2000);
                return;
            }
            const seenAdIds = new Set();
            allLinks.forEach(link => {
                const match = link.href.match(/adId=(\d+)/);
                const adId = match ? match[1] : null;
                if (!adId || seenAdIds.has(adId)) return;
                seenAdIds.add(adId);
                let el = link.parentElement;
                for (let i = 0; i < 8; i++) {
                    if (!el) break;
                    const testId = el.getAttribute('data-testid');
                    if (testId && testId.match(/^savedadsitemrow-wrapper-\d+$/)) {
                        if (el.offsetHeight > 0) addButtonToItem(el);
                        break;
                    }
                    el = el.parentElement;
                }
            });
        } else {
            let productLinks = document.querySelectorAll('a[href*="/iad/kaufen-und-verkaufen/d/"]');
            if (productLinks.length === 0) {
                productLinks = document.querySelectorAll('a[href*="/iad/"][href*="/d/"]');
            }
            if (productLinks.length === 0) {
                console.warn('Willbay: No product links found. Retrying...');
                setTimeout(processSearchItems, 2000);
                return;
            }
            const items = new Set();
            productLinks.forEach(link => {
                let current = link.parentElement;
                for (let i = 0; i < 5; i++) {
                    if (!current) break;
                    const testId = current.getAttribute('data-testid');
                    if (testId && testId.match(/^top-ad-\d+$/)) {
                        items.add(current);
                        break;
                    }
                    if (current.parentElement && current.parentElement.querySelectorAll(':scope > div').length > 0) {
                        const parentChildren = Array.from(current.parentElement.children);
                        if (parentChildren.includes(current) && current.offsetHeight > 0) {
                            items.add(current);
                            break;
                        }
                    }
                    current = current.parentElement;
                }
            });
            const itemsArray = Array.from(items);
            console.log('Willbay: Found ' + itemsArray.length + ' unique search items');
            itemsArray.forEach(item => {
                if (item.offsetHeight > 0) addButtonToItem(item);
            });
        }
    }

    // ── Bootstrap ─────────────────────────────────────────────────────────────

    console.log('Willbay script initializing. isDetailPage:', isDetailPage);

    if (isDetailPage) {
        let attempts = 0;
        const detailInterval = setInterval(function() {
            attempts++;
            const success = addButtonToDetailPage();
            if (success || attempts >= 20) clearInterval(detailInterval);
        }, 500);
    } else {
        processSearchItems();
        setTimeout(processSearchItems, 500);
        setTimeout(processSearchItems, 1000);

        const observer = new MutationObserver(function(mutations) {
            let shouldProcess = false;
            for (const mutation of mutations) {
                if (mutation.addedNodes.length > 0) {
                    shouldProcess = true;
                    break;
                }
            }
            if (shouldProcess) {
                clearTimeout(observer.timeout);
                observer.timeout = setTimeout(processSearchItems, 100);
            }
        });

        observer.observe(document.body, { childList: true, subtree: true });
        setInterval(processSearchItems, 2000);
    }

    console.log('Willhaben Search Button Adder script loaded');
})();
