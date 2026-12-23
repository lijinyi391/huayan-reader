;(function () {
    const script = document.currentScript;
    const base = new URL(".", script.src);
    const { title, file, email, id1, id2, data } = script.dataset;

    function device() {
        const ua = navigator.userAgent;
        if (/iPhone|iPod|Windows Phone|Android.*Mobile|Opera Mini/i.test(ua)) return "phone";
        if (/iPad|Tablet|Android/i.test(ua) ||
            (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1)) return "tablet";
        return /Mobi/i.test(ua) || navigator.userAgentData?.mobile ? "phone" : "desktop";
    }

    function load(tablet) {
        const reader = () => tablet ? window.huayanTest18 : window;
        const ready = () => typeof reader()?.openCompareFile === "function";
        if (ready()) return Promise.resolve(reader());
        const key = tablet ? "huayanTabletPending" : "huayanDesktopPending";
        if (!window[key]) {
            window[key] = new Promise((resolve, reject) => {
                const s = document.createElement("script");
                s.charset = "UTF-8";
                s.src = new URL(tablet ? "test/compare.min.js" : "compare.min.js", base);
                s.onload = () => ready() ? resolve(reader()) : reject(new Error("閱讀程式版本不符"));
                s.onerror = () => reject(new Error("無法載入閱讀程式"));
                document.head.appendChild(s);
            }).finally(() => { delete window[key]; });
        }
        return window[key];
    }

    async function start() {
        const mode = script.dataset.device || "auto";
        const kind = mode === "tablet" || mode === "desktop"
            ? mode
           : device();
        if (kind === "phone") throw new Error("對讀請使用電腦或平板。");
        /* V1.72 內嵌資料、V1.75 指定標題及 TXT */
        if (data !== undefined || id1 !== undefined || id2 !== undefined) {
            if (!title?.trim() || !id1?.trim() || !id2?.trim() || /[<>]/.test(id1 + id2))
                throw new Error("請核對 TITLE、ID1、ID2");
            if (data !== undefined) {
                if (!data.trim() || file !== undefined) throw new Error("內嵌入口只需提供非空白的 data，請移除 file");
                const reader = await load(kind === "tablet");
                return reader.openCompare(id1, id2, data, email, title);
            }
            if (!file?.trim()) throw new Error("請提供 FILE 或 data");
            const reader = await load(kind === "tablet");
            return reader.openCompareFile(id1, id2, file, email, title);
        }

        /* V1.76 由目錄取得品名與科判 */
        const match = /^([0-3][0-9])\/([BC][0-9]+(?:-[0-9A-Z]+)?)\.txt$/.exec(file);
        if (!title?.trim() || !match) throw new Error("請核對經名及檔案路徑");
        const reader = await load(kind === "tablet");
        if (typeof reader.openCompareIndexed === "function") {
            return reader.openCompareIndexed(title, file, email);
        }

        /* 平板 V1.80 由此讀取科判，再交給原有的 TXT 閱讀功能 */
        const [, folder, key] = match;
        const url = new URL("../huayan-data/" + folder + "/index.json", base);
        const response = await fetch(url, { cache: "no-store" });
        if (!response.ok) throw new Error(folder + "/index.json HTTP " + response.status);
        const index = await response.json();
        function label(value) {
            if (typeof value !== "string" || !value.trim() || /[<>]/.test(value))
                throw new Error("請核對目錄中的品名及 " + key);
            return value.trim();
        }
        const section = label(index[key]);
        const suffix = key.startsWith("B") ? "(疏)" : "(鈔)";
        if (/\([疏鈔]\)$/.test(section) && !section.endsWith(suffix))
            throw new Error("疏鈔類別不符");
        const subtitle = section.endsWith(suffix) ? section : section + suffix;
        return reader.openCompareFile(label(index.ID1), subtitle, file, email, title);
    }

    if (file || title || data !== undefined || id1 !== undefined || id2 !== undefined) start().catch(error => alert(error.message));
})();
