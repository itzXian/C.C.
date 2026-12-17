"use strict";
/* ========== Version: 2.0 ==========
Reference:
https://www.clashverge.dev/guide/script.html
https://github.com/yyhhyyyyyy/selfproxy/blob/cb1470d2a321051573d3ecc902a692173b9dd787/Mihomo/Extension_Script/script.js
*/

/* ========== Options ========== */
const options = [
    "configBase",
    "configGeo",
    "configExternalController",
    "configHosts",
    "configDns",
    "configTun",
    //"configAdblockDns",
    //"configExitProvider",
    "addIcons",
    //"shortProxyNames",
    //"tailscale",
    //"rdma",
    //"configMultiUsers",
    //"chromium",
    //"edge",
    //"firefox",
    //"quetta",
    //"tor",
    //"via",
    //"vivaldi",
    //"waterfox",
    //"yandex",
    "downloader",
    "bittorrent",
    "hoyo",
    "sbcz",
    "ehentai_media",
    "ehentai",
    "ad",
    "pixiv",
    //"deepseek",
    "ai",
    "steam_cn",
    "steam",
    "github",
    "microsoft",
    "google_media",
    "youtube",
    "google_fcm",
    "google",
    "apple_cn",
    "apple",
    "twitter_media",
    "twitter",
    "telegram",
    "discord_media",
    "discord",
    "tiktok",
    "non_jp",
    "jp",
    "non_cn",
    "cn",
    "final",
];

/* ========== Help Functions ========== */
const hasValue = (value) => {
    if (value == null)             return false;
    if (typeof value === "string") return value.trim() !== "";
    if (Array.isArray(value))      return value.length > 0;
    if (typeof value === "object") return Object.keys(value).length > 0;
    return true;
};

const mergeInto = (target, source) => {
    for (const key of Object.keys(source)) {
        if      (Array.isArray(target[key]))      { target[key] = target[key].concat(source[key]); }
        else if (typeof target[key] === "object") { Object.assign(target[key], source[key]); }
        else                                      { target[key] = source[key]; }
    }
};

/* ========== Build Proxy Groups ========== */
const Filter = {
    hk:      "香港|HK|Hong|🇭🇰",
    tw:      "台湾|TW|Taiwan|Wan|🇹🇼|🇨🇳",
    sg:      "新加坡|狮城|SG|Singapore|🇸🇬",
    jp:      "日本|JP|Japan|🇯🇵",
    kr:      "韩国|韓|KR|Korea|🇰🇷",
    au:      "澳大利亚|澳|AU|Australia|🇦🇺",
    us:      "美国|US|United States|America|🇺🇸",
    uk:      "英国|UK|United Kingdom|🇬🇧",
    fr:      "法国|FR|France|🇫🇷",
    de:      "德国|DE|Germany|🇩🇪",
    exclude: "剩余|到期",
};

const regex_cache = new Map();
const buildRegex = (include = "", exclude = "") => {
    const key = `${include}|${exclude}`;
    if (!regex_cache.has(key)) {
        const new_include = include ? `(?=.*(${include}))` : "";
        const new_exclude = exclude ? `(?!.*(${exclude}))` : "";
        regex_cache.set(key, `^${new_include}${new_exclude}.*$`);
    }
    return regex_cache.get(key);
}

const flbk_groups = [
    { name: "FLBK HK",       type: "fallback", filter: buildRegex(Filter.hk), proxies: ["AUTO HK"] },
    { name: "FLBK SG",       type: "fallback", filter: buildRegex(Filter.sg), proxies: ["AUTO SG"] },
    { name: "FLBK JP",       type: "fallback", filter: buildRegex(Filter.jp), proxies: ["AUTO JP"] },
    { name: "FLBK US",       type: "fallback", filter: buildRegex(Filter.us), proxies: ["AUTO US"] },
    { name: "FLBK HKSGJPUS", type: "fallback", filter: buildRegex(`${Filter.hk}|${Filter.sg}|${Filter.jp}|${Filter.us}`), proxies: ["AUTO HK", "AUTO SG", "AUTO JP", "AUTO US"] },
    { name: "AUTO HK",       type: "url-test", filter: buildRegex(Filter.hk), hidden: true },
    { name: "AUTO SG",       type: "url-test", filter: buildRegex(Filter.sg), hidden: true },
    { name: "AUTO JP",       type: "url-test", filter: buildRegex(Filter.jp), hidden: true },
    { name: "AUTO US",       type: "url-test", filter: buildRegex(Filter.us), hidden: true },
    //{ name: "AUTO JP (1X)",  type: "url-test", filter: buildRegex(Filter.jp), "exclude-filter": "([.0][1-9]|[^.0][2-9])[倍xX✕✖⨉]", hidden: true },
    //{ name: "AUTO !JP",      type: "url-test", filter: buildRegex("", `${Filter.exclude}|${Filter.jp}`), hidden: true },
    //{ name: "AUTO ALL",      type: "url-test", filter: buildRegex(""), hidden: true },
];
const lbch_groups = [
    { name: "LBCH HK", type: "load-balance", filter: buildRegex(Filter.hk), strategy: "consistent-hashing", timeout: 1000 },
    { name: "LBCH SG", type: "load-balance", filter: buildRegex(Filter.sg), strategy: "consistent-hashing", timeout: 1000 },
    { name: "LBCH JP", type: "load-balance", filter: buildRegex(Filter.jp), strategy: "consistent-hashing", timeout: 1000 },
    { name: "LBCH US", type: "load-balance", filter: buildRegex(Filter.us), strategy: "consistent-hashing", timeout: 1000 },
    { name: "FLBK (LBCH HKSGJPUS)", type: "fallback", use: [], proxies: ["LBCH HK", "LBCH SG", "LBCH JP", "LBCH US"] },
];
const relay_groups = [
    ...lbch_groups, ...flbk_groups,
    { name: "LBRR HK", type: "load-balance", filter: buildRegex(Filter.hk), strategy: "round-robin", timeout: 1000 },
    { name: "LBRR SG", type: "load-balance", filter: buildRegex(Filter.sg), strategy: "round-robin", timeout: 1000 },
    { name: "LBRR JP", type: "load-balance", filter: buildRegex(Filter.jp), strategy: "round-robin", timeout: 1000 },
    { name: "LBRR US", type: "load-balance", filter: buildRegex(Filter.us), strategy: "round-robin", timeout: 1000 },
    { name: "LBSS HKSGJPUS", type: "load-balance", filter: buildRegex(`${Filter.hk}|${Filter.sg}|${Filter.jp}|${Filter.us}`), strategy: "sticky-sessions", timeout: 1000 },
];
const exit_groups = [
    ...lbch_groups, ...flbk_groups,
];

const buildGroup = (overrides) => ({
    name:               overrides.name,
    hidden:             true,
    url:                "https://www.google.com/generate_204",
    interval:           300,   // s
    "expected-status":  "200/204/302",
    timeout:            3000,  // ms
    "max-failed-times": 1,
    //"exclude-filter":   "[^.0][1-9][倍xX✕✖⨉]",
    //"exclude-filter":   "([.0][1-9]|[^.0][2-9])[倍xX✕✖⨉]",
    //"exclude-filter":   "([.0][1-9]|1)[倍xX✕✖⨉]",
    tolerance:          100,   // ms
    ...overrides,
});

const buildGroupsWithProviders = (proxies = [], groups = [], providerKeys = [], prefix = "", selector = "") => {
    const hasProviders = hasValue(providerKeys);
    const proxyNames = hasValue(proxies) ? proxies.map(p => p.name) : [];

    const result = {};
    result.groups = groups
    .map(g => ({
        use:     providerKeys,
        ...g,
        name:    `${prefix}${g.name}`,
        proxies: g?.proxies
            ? g.proxies.map(p => `${prefix}${p}`)
            : [].concat(proxyNames.filter(n => n.match(g.filter))),
    }))
    .filter(g => (hasProviders || hasValue(g.proxies)));

    result.selectors = [
        {
            name:    `${prefix}${selector}`,
            proxies: [...result.groups.filter(g => !g?.hidden).map(g => g.name ), ...proxyNames],
            use:     providerKeys,
        },
    ].map(g => buildGroup({ ...g, type: "select", hidden: false }));

    return result;
};

const buildGroupsWithProvidersWrapper = (proxies = [], groups = [], providerKeys = [], prefix = "", selector = "") => {
    const result = buildGroupsWithProviders(proxies, groups, providerKeys, prefix, selector);
    if (hasValue(providerKeys)) {
        const tempSelectorNames = providerKeys.map(key => {
            const temp = buildGroupsWithProviders("", groups, [key], key, selector);
            mergeInto(result, temp);
            return temp.selectors[0].name;
        });
        result.selectors[0].proxies.unshift(...tempSelectorNames);
    }
    return result;
};

const excludeProviders = (providers = {}, filter = "") => {
    const resultProviders = {};
    for (const [key, value] of Object.entries(providers)) {
        if (!(value?.custom ?? "").includes(filter)) resultProviders[key] = { ...value };
    }
    return resultProviders;
};

const buildExitProviders = (providers) => {
    const exitProviders = {};
    for (const [key, value] of Object.entries(providers)) {
        const exitProviderKey = `_${key}`;
        const override = {
            ...(value?.override ?? {}),
            "dialer-proxy": "RELAY",
            "additional-prefix": exitProviderKey,
        };
        exitProviders[exitProviderKey] = {
            ...value,
            override,
        };
    }
    return exitProviders;
};

const buildProxiesGroupsProviders = (proxies = [], providers = {}) => {
    const hasProviders = hasValue(providers);

    const relayProviders = hasProviders
        ? excludeProviders(providers, "EXIT")
        : {};
    const relayProviderKeys = Object.keys(relayProviders);
    const relay = relayProviderKeys.length > 1
        ? buildGroupsWithProvidersWrapper(proxies, relay_groups, relayProviderKeys, "", "RELAY")
        : buildGroupsWithProviders       (proxies, relay_groups, relayProviderKeys, "", "RELAY")

    const exitProviders = hasProviders
        ? buildExitProviders(excludeProviders(providers, "RELAY"))
        : buildExitProviders({ "provider-exit": { type: "inline", payload: proxies } });
    const exitProviderKeys = Object.keys(exitProviders);
    const exit = exitProviderKeys.length > 1
        ? buildGroupsWithProvidersWrapper(proxies, exit_groups, exitProviderKeys, "_", "EXIT")
        : buildGroupsWithProviders       (proxies, exit_groups, exitProviderKeys, "_", "EXIT")

    const groups = config_exit_provider?.enable
        ? [...exit.selectors, ...relay.selectors, ...exit.groups, ...relay.groups]
        : [...relay.groups];
    const groupNames = groups.filter(g => !g?.hidden).map(g => g.name);

    const selectors = [
        {
            name: "SELECTOR",
            proxies: [...groupNames, "PASS", "DIRECT", "REJECT"],
            "include-all": true,
        },
    ].map(g => buildGroup({ ...g, type: "select", hidden: false }));

    return {
        prebuiltProxies: {
            default: ["SELECTOR", ...groupNames, "PASS", "DIRECT", "REJECT"],
            prefer(filter) { return  this.default.find(g => g.match(filter)) || "" },
        },
        prebuiltGroups: [...groups.map(g => buildGroup(g)), ...selectors],
        prebuiltProviders: { ...relayProviders, ...(config_exit_provider?.enable ? exitProviders : {}) }
    };
};

/* ========== DNS, TUN, Rule Providers, Rules, Proxy Groups, Etc ==========
Docs:
https://wiki.metacubex.one/config/general
https://wiki.metacubex.one/config/general#api
https://wiki.metacubex.one/config/general/#geoip
https://wiki.metacubex.one/config/dns
https://wiki.metacubex.one/config/inbound/tun
https://wiki.metacubex.one/config/rule-providers
https://wiki.metacubex.one/config/rule-providers/content
https://wiki.metacubex.one/handbook/syntax/#_8
https://wiki.metacubex.one/config/rules
https://wiki.metacubex.one/config/proxy-groups
https://wiki.metacubex.one/config/proxy-groups/load-balance
https://wiki.metacubex.one/config/proxy-providers
https://wiki.metacubex.one/config/proxies/dialer-proxy
https://wiki.metacubex.one/config/proxies/tailscale
*/

const buildCommonSubRules = (target) => [
    "RULE-SET,      non_jp,             PASS",
    "RULE-SET,      jp_domain,          PASS",
    "RULE-SET,      jp_geosite,         PASS",
    `GEOSITE,       geolocation-!cn,    ${target}`,
    "GEOSITE,       private,            PASS",
    "GEOSITE,       CN,                 PASS",
    "GEOIP,         private,            PASS,            no-resolve",
    "GEOIP,         CN,                 PASS,            no-resolve",
    `MATCH,                             ${target}`,
];

const addNameserverPolicy = (config, obj) => {
    if (config?.dns) { config.dns["nameserver-policy"] = { ...config.dns["nameserver-policy"], ...obj }; }
};

const Units = {
    /*
    unit1: {
        "rule-providers": {},
        rules:            [],
        "sub-rules":      {},
        "proxy-groups":   [],
        override:         (args) => fn(args),
        overrideFinal:    (args) => fn(args),
    },
    unit2: { ... },
    unit3: { ... },
    */
};

const config_base = {
    "mixed-port":          7890,
    "allow-lan":           true,
    mode:                  "rule",
    "log-level":           "warning",
    ipv6:                  false,
    "find-process-mode":   "strict",
    profile:               { "store-selected": true, "store-fake-ip": true },
    "unified-delay":       true,
    "tcp-concurrent":      true,
    sniffer: {
        enable:                 true,
        "force-dns-mapping":    true,
        "parse-pure-ip":        true,
        "override-destination": false,
        sniff: {
            HTTP: { ports: [80, "8080-8880"], "override-destination": true },
            TLS:  { ports: [443, 8443] },
            QUIC: { ports: [443, 8443] },
        },
        "skip-domain": ["Mijia Cloud", "+.push.apple.com"],
        "skip-src-address": ["192.168.0.3/32"],
        "skip-dst-address": ["192.168.0.3/32"],
    },
};
Units.configBase = { override: (config) => Object.assign(config, config_base) };

const cdn = "https://cdn.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@release";
const config_geo = {
    "geox-url": {
        geoip:   `${cdn}/geoip.dat`,
        geosite: `${cdn}/geosite.dat`,
        mmdb:    `${cdn}/geoip.metadb`,
        asn:     `${cdn}/GeoLite2-ASN.mmdb`,
    },
    "geo-auto-update":     true,
    "geo-update-interval": 24,
};
Units.configGeo = { override: (config) => Object.assign(config, config_geo) };

const port   = Math.floor(Math.random() * 9999) + 10000;
const secret = Math.random().toString(36).slice(2);
const config_external_controller = {
    "external-controller": `0.0.0.0:${port}`,
    "secret":              secret,
    "external-ui":         "ui",
    "external-ui-url":     "https://github.com/Zephyruso/zashboard/releases/latest/download/dist-no-fonts.zip",
};
Units.configExternalController = { override: (config) => Object.assign(config, config_external_controller) };

const config_hosts = {
    "dns.alidns.com":        ["223.5.5.5", "223.6.6.6", "2400:3200:baba::1", "2400:3200::1"],
    "127.0.0.1.sslip.io":    "127.0.0.1",
    "127.atlas.skk.moe":     "127.0.0.1",
    "cdn.jsdelivr.net":      "cdn.jsdelivr.net.cdn.cloudflare.net",
};
Units.configHosts = { override: (config) => Object.assign(config, { hosts: config_hosts }) };

const config_exit_provider = {};
Units.configExitProvider = { override: () => config_exit_provider.enable = true };

const direct_dns    = ["https://dns.alidns.com/dns-query", "https://doh.pub/dns-query"];
const proxy_dns     = ["https://1.1.1.1/dns-query", "https://dns.google/dns-query"];
const adblock_dns   = ["https://dns.adguard-dns.com/dns-query"];
const config_dns = {
    enable:                true,
    "cache-algorithm":     "arc",
    "use-hosts":           true,
    "use-system-hosts":    true,
    "prefer-h3":           false,
    "respect-rules":       true,
    ipv6:                  false,
    "default-nameserver":  [
        "https://223.5.5.5/dns-query",
        "https://1.12.12.12/dns-query",
        "https://120.53.53.53/dns-query"
    ],
    "enhanced-mode":       "fake-ip",
    "fake-ip-range":       "198.18.0.1/16",
    "fake-ip-filter-mode": "rule",
    "fake-ip-filter": [
        "GEOSITE,  private,            real-ip",
        "GEOSITE,  connectivity-check, real-ip",
        "GEOSITE,  category-ntp,       real-ip",
        "GEOSITE,  category-stun,      real-ip",
        "GEOSITE,  category-ddns,      real-ip",
        "MATCH,                        fake-ip",
    ],
    "nameserver-policy":       {},
    nameserver:                proxy_dns,
    "proxy-server-nameserver": direct_dns,
    "direct-nameserver":       direct_dns,
};
Units.configDns = { override: (config) => Object.assign(config, { dns: config_dns }) };

Units.configAdblockDns = { override: (config) => config.dns.nameserver = adblock_dns };

const config_tun = {
    enable:                  true,
    stack:                   "system",
    "auto-route":            true,
    "auto-redirect":         true,
    "auto-detect-interfact": true,
    "dns-hijack":            ["any:53", "tcp://any:53"],
    "strict-route":          true,
};
Units.configTun = { override: (config) => Object.assign(config, { tun: config_tun }) };

const config_multi_users = [
    { name: "User01", type: "mixed", port: 7891, listen: "0.0.0.0", proxy: "USER01"},
    { name: "User02", type: "mixed", port: 7892, listen: "0.0.0.0", proxy: "USER02"},
    { name: "User11", type: "mixed", port: 7881, listen: "0.0.0.0", proxy: "USER11"},
    { name: "User12", type: "mixed", port: 7882, listen: "0.0.0.0", proxy: "USER12"},
];
Units.configMultiUsers = {
    "rules": [
        "SUB-RULE,      (IN-USER,User01),    sub_user01",
        "SUB-RULE,      (IN-USER,User02),    sub_user02",
        "SUB-RULE,      (IN-USER,User11),    sub_user11",
        "SUB-RULE,      (IN-USER,User12),    sub_user12",
    ],
    "sub-rules": {
        sub_user01: buildCommonSubRules("USER01"),
        sub_user02: buildCommonSubRules("USER02"),
        sub_user11: buildCommonSubRules("USER11"),
        sub_user12: buildCommonSubRules("USER12"),
    },
    "proxy-groups": [
        { name: "USER01", proxies: "HK" },
        { name: "USER02", proxies: "SG" },
        { name: "USER11", proxies: "HK" },
        { name: "USER12", proxies: "SG" },
    ],
    override: (config) => Object.assign(config, { listeners: config_multi_users })
};


Units.hoyo = {
    "rule-providers": {
        hoyo_proxy: { type: "inline", behavior: "classical", payload: [
            "AND,((DST-PORT,8999),(NETWORK,tcp))",  // GI
        ]},
        hoyo_etc_ys: { type: "inline", behavior: "classical", payload: [
            "DOMAIN,dispatchosglobal.yuanshen.com", // GI
            "DOMAIN,oseurodispatch.yuanshen.com",   // GI
            "DOMAIN,osusadispatch.yuanshen.com",    // GI
            "DOMAIN,osuspider.yuanshen.com",        // GI
            "DOMAIN,autopatchhk.yuanshen.com",      // GI
            "DOMAIN,osasiadispatch.yuanshen.com",   // GI
        ]},
        hoyo_direct: { type: "inline", behavior: "classical", payload: [
            "AND,((DST-PORT,22101-22102),(NETWORK,udp))",     // GI
            "AND,((DST-PORT,23301/23801),(NETWORK,udp))",     // HSR
            "AND,((DST-PORT,20501),(NETWORK,udp))",           // ZZZ
        ]},
        hoyo_etc_gi: { type: "inline", behavior: "classical", payload: [
            "DOMAIN-REGEX,[\\w-]*log-upload-os\\.hoyoverse\\.com", // don't know why but this reduces ping...?
            "DOMAIN,minor-api-os.hoyoverse.com",
            //"DOMAIN,asia-ugc-api.hoyoverse.com",
            //"DOMAIN,asia-ugc-upload.hoyoverse.com",
            //"DOMAIN,asia-ugc-api-static.hoyoverse.com",
            "DOMAIN-REGEX,asia-ugc[\\w-]*\\.hoyoverse\\.com", // GI UGC
        ]},
    },
    "rules": [
        "RULE-SET,      hoyo_direct,        HOYO_DIRECT",
        "RULE-SET,      hoyo_etc_gi,        HOYO_ETC_GI",
        "RULE-SET,      hoyo_proxy,         HOYO_PROXY",
        "RULE-SET,      hoyo_etc_ys,        HOYO_ETC_YS",
        "GEOSITE,       mihoyo-cn,          HOYO_DIRECT",
        "GEOSITE,       mihoyo,             HOYO_PROXY",
    ],
    "proxy-groups": [
        { name: "HOYO_PROXY", proxies: "RELAY", url: "https://sdk.hoyoverse.com/hk4e/announcement/index.html?detect=123" },
        { name: "HOYO_ETC_YS", proxies: ["HOYO_PROXY", "DIRECT"], url: "https://sdk.hoyoverse.com/hk4e/announcement/index.html?detect=123" },
        { name: "HOYO_DIRECT", proxies: ["DIRECT", "HOYO_PROXY"], url: "https://sdk.hoyoverse.com/hk4e/announcement/index.html?detect=123" },
        { name: "HOYO_ETC_GI", proxies: ["DIRECT", "HOYO_PROXY"], url: "https://sdk.hoyoverse.com/hk4e/announcement/index.html?detect=123" },
    ],
    override: (config) => addNameserverPolicy(config, {
        "RULE-SET:hoyo_direct": direct_dns,
        "RULE-SET:hoyo_proxy": proxy_dns,
        "GEOSITE:mihoyo-cn": direct_dns,
        "GEOSITE:mihoyo": proxy_dns,
    }),
};

Units.sbcz = {
    "rule-providers": {
        sbcz: { type: "inline", behavior: "classical", payload: [
            "DOMAIN-SUFFIX,xoyo.games",
            "DOMAIN-SUFFIX,amazingseasun.com",
            "DOMAIN-SUFFIX,amazingseasuncdn.com",
            "AND,((PROCESS-NAME,com.seasun.snowbreak.google),(DST-PORT,1883))",
        ]},
    },
    "rules": [
        "RULE-SET,      sbcz,               DIRECT",
    ],
    //"proxy-groups": [{ name: "SBCZ", proxies: "DIRECT" }],
};

Units.ad = {
    "rules": ["GEOSITE,       category-ads-all,   AD"],
    "proxy-groups": [{ name: "AD", proxies: "REJECT" }],
};

Units.chromium = {
    "rule-providers": { chromium: { type: "inline", behavior: "classical", payload: ["PROCESS-NAME,chromium"]} },
    "rules": ["SUB-RULE,(RULE-SET,chromium),sub_chromium"],
    "sub-rules": { sub_chromium: buildCommonSubRules("CHROMIUM") },
    "proxy-groups": [{ name: "CHROMIUM", proxies: "(HK|SG)" }],
    override: (config) => addNameserverPolicy(config, { "RULE-SET:chromium": proxy_dns }),
};

Units.edge = {
    "rule-providers": { edge: { type: "inline", behavior: "classical", payload: ["PROCESS-NAME,com.microsoft.emmx"]} },
    "rules": ["SUB-RULE,(RULE-SET,edge),sub_edge"],
    "sub-rules": { sub_edge: buildCommonSubRules("EDGE") },
    "proxy-groups": [{ name: "EDGE", proxies: "(HK|SG)" }],
    override: (config) => addNameserverPolicy(config, { "RULE-SET:edge": proxy_dns }),
};

Units.firefox = {
    "rule-providers": { firefox: { type: "inline", behavior: "classical", payload: ["PROCESS-NAME-REGEX,(?:org.mozilla.)?firefox"]} },
    "rules": ["SUB-RULE,(RULE-SET,firefox),sub_firefox"],
    "sub-rules": { sub_firefox: buildCommonSubRules("FIREFOX") },
    "proxy-groups": [{ name: "FIREFOX", proxies: "(HK|SG)" }],
    override: (config) => addNameserverPolicy(config, { "RULE-SET:firefox": proxy_dns }),
};

Units.quetta = {
    "rule-providers": { quetta: { type: "inline", behavior: "classical", payload: ["PROCESS-NAME,net.quetta.browser"]} },
    "rules": ["SUB-RULE,(RULE-SET,quetta),sub_quetta"],
    "sub-rules": { sub_quetta:  buildCommonSubRules("QUETTA") },
    "proxy-groups": [{ name: "QUETTA",  proxies: "(HK|SG)" }],
    override: (config) => addNameserverPolicy(config, { "RULE-SET:quetta": proxy_dns }),
};

Units.tor = {
    "rule-providers": { tor: { type: "inline", behavior: "classical", payload: ["PROCESS-NAME,org.torproject.torbrowser"]} },
    "rules": ["SUB-RULE,(RULE-SET,tor),sub_tor"],
    "sub-rules": { sub_tor: buildCommonSubRules("TOR") },
    "proxy-groups": [{ name: "TOR", proxies: "(HK|SG)" }],
    override: (config) => addNameserverPolicy(config, { "RULE-SET:tor": proxy_dns }),
};

Units.via = {
    "rule-providers": { via: { type: "inline", behavior: "classical", payload: ["PROCESS-NAME,mark.via.gp"]} },
    "rules": ["SUB-RULE,(RULE-SET,via),sub_via"],
    "sub-rules": { sub_via: buildCommonSubRules("VIA") },
    "proxy-groups": [{ name: "VIA", proxies: "(HK|SG)" }],
    override: (config) => addNameserverPolicy(config, { "RULE-SET:via": proxy_dns }),
};

Units.vivaldi = {
    "rule-providers": { vivaldi: { type: "inline", behavior: "classical", payload: ["PROCESS-NAME-REGEX,(com.vivaldi.browser|vivaldi)"]} },
    "rules": ["SUB-RULE,(RULE-SET,vivaldi),sub_vivaldi"],
    "sub-rules": { sub_vivaldi: buildCommonSubRules("VIVALDI") },
    "proxy-groups": [{ name: "VIVALDI", proxies: "(HK|SG)" }],
    override: (config) => addNameserverPolicy(config, { "RULE-SET:vivaldi": proxy_dns }),
};

Units.waterfox = {
    "rule-providers": { waterfox: { type: "inline", behavior: "classical", payload: ["PROCESS-NAME-REGEX,(net.waterfox.android.release|waterfox)"]} },
    "rules": ["SUB-RULE,(RULE-SET,waterfox),sub_waterfox"],
    "sub-rules": { sub_waterfox: buildCommonSubRules("WATERFOX") },
    "proxy-groups": [{ name: "WATERFOX", proxies: "(HK|SG)" }],
    override: (config) => addNameserverPolicy(config, { "RULE-SET:waterfox": proxy_dns }),
};

Units.yandex = {
    "rule-providers": { yandex: { type: "inline", behavior: "classical", payload: ["PROCESS-NAME,com.yandex.browser"]} },
    "rules": ["SUB-RULE,(RULE-SET,yandex),sub_yandex"],
    "sub-rules": { sub_yandex: buildCommonSubRules("YANDEX") },
    "proxy-groups": [{ name: "YANDEX", proxies: "(HK|SG)" }],
    override: (config) => addNameserverPolicy(config, { "RULE-SET:yandex": proxy_dns }),
};

Units.downloader = {
    "rule-providers": {
        downloader: { type: "inline", behavior: "classical", payload: [
            "PROCESS-NAME,idm.internet.download.manager",
            "PROCESS-NAME,(com.gianlu.aria2app|aria2c)",
            "PROCESS-NAME-REGEX,(com.fluxdown.app|fluxdownd)",
        ]},
    },
    "rules": ["SUB-RULE,(RULE-SET,downloader),sub_downloader"],
    "sub-rules": { sub_downloader: buildCommonSubRules("DOWNLOADER") },
    "proxy-groups": [{ name: "DOWNLOADER", proxies: "LBRR" }],
    override: (config) => addNameserverPolicy(config, { "RULE-SET:downloader": proxy_dns }),
};

Units.bittorrent = {
    "rule-providers": {
        bittorrent: { type: "inline", behavior: "classical", payload: [
            "PROCESS-NAME-REGEX,.*qbittorrent.*",
        ]},
    },
    "rules": ["RULE-SET,       bittorrent,         BITTORRENT"],
    "proxy-groups": [{ name: "BITTORRENT"}],
    override: (config) => addNameserverPolicy(config, { "RULE-SET:bittorrent": proxy_dns }),
}

Units.ehentai = {
    "rules": ["GEOSITE,       ehentai,            EHENTAI"],
    "proxy-groups": [{ name: "EHENTAI", proxies: "(HK|SG)" }],
    override: (config) => addNameserverPolicy(config, { "GEOSITE:ehentai": proxy_dns }),
};

Units.ehentai_media = {
    "rules": [
        "DOMAIN-SUFFIX, s.e-hentai.org,     EHENTAI_MEDIA",
        "DOMAIN-SUFFIX, s.exhentai.org,     EHENTAI_MEDIA",
        "DOMAIN-SUFFIX, hath.network,       EHENTAI_MEDIA",
    ],
    "proxy-groups": [{ name: "EHENTAI_MEDIA", proxies: "LBRR", url: "http://hath.network" }],
};

Units.rdma = {
    "rules": ["DOMAIN,        rdma.ooguy.com,     RIDDLE_MASTER_ASSISTANT"],
    "proxy-groups": [{ name: "RIDDLE_MASTER_ASSISTANT", proxies:"LBSS" , url: "https://rdma.ooguy.com/status", "include-all": true }],
};

Units.github = {
    "rules": [
        "GEOSITE,       npmjs,              FINAL",
        "GEOSITE,       github,             GITHUB",
    ],
    "proxy-groups": [{ name: "GITHUB", proxies: "RELAY", url: "https://avatars.githubusercontent.com/0" }],
};

Units.microsoft = {
    "rules": ["GEOSITE,       microsoft,          MICROSOFT"],
    "proxy-groups": [{ name: "MICROSOFT" }],
};

Units.steam_cn = {
    "rules": [
        "GEOSITE,       steam@cn,           STEAM_CN",
        "DOMAIN-SUFFIX, steamserver.net,    STEAM_CN",
    ],
    "proxy-groups": [{ name: "STEAM_CN", proxies: "DIRECT" }],
};

Units.steam = {
    "rules": ["GEOSITE,       steam,              STEAM"],
    "proxy-groups": [{ name: "STEAM" }],
};

Units.pixiv = {
    "rules": ["GEOSITE,       pixiv,              PIXIV"],
    "proxy-groups": [{ name: "PIXIV" }],
    override: (config) => addNameserverPolicy(config, { "+.pximg.net": proxy_dns }),
};

Units.deepseek = {
    "rules": ["GEOSITE,       deepseek,           DEEPSEEK"],
    "proxy-groups": [{ name: "DEEPSEEK" }],
};

Units.ai = {
    "rules": ["GEOSITE,       category-ai-!cn,    AI"],
    "proxy-groups": [{ name: "AI" }],
};

Units.youtube = {
    "rules": ["GEOSITE,       youtube,            YOUTUBE"],
    "proxy-groups": [{ name: "YOUTUBE" }],
};

Units.google_media = {
    "rule-providers": {
        google_media: { type: "inline", behavior: "classical", payload: [
            "DOMAIN-SUFFIX,googlevideo.com",
            "DOMAIN-SUFFIX,xn--ngstr-lra8j.com",
            "DOMAIN-SUFFIX,googleusercontent.com",
            "DOMAIN-SUFFIX,gvt1.com",
            "DOMAIN-REGEX,dl.[\w-]*google.com",
        ]},
    },
    "rules": ["RULE-SET,      google_media,       GOOGLE_MEDIA"],
    "proxy-groups": [{ name: "GOOGLE_MEDIA", proxies: "RELAY" }],
    override: (config) => addNameserverPolicy(config, { "+.googlevideo.com": proxy_dns }),
};

const google_fcm_hosts = {
    "mtalk.google.com": [
        "142.251.2.188", "74.125.23.188", "142.251.169.188", "142.250.157.188", "172.217.194.188", "172.253.134.188", "142.251.2.188", "172.217.221.188", "192.178.230.188", "74.125.204.188",
        "172.253.63.188",
    ],
    "alt1-mtalk.google.com": [
        "172.217.216.188", "192.179.26.188", "172.217.78.188", "192.179.26.188", "142.251.169.188", "142.251.169.188", "172.217.216.188", "192.179.26.188", "192.179.26.188", "192.179.26.188", "192.179.26.188",
        "192.178.131.188",
    ],
    "alt2-mtalk.google.com": [
        "172.253.145.188", "172.217.78.188", "142.250.101.188", "172.217.78.188", "192.179.26.188", "192.179.26.188", "172.253.145.188", "172.217.78.188", "172.217.78.188", "172.217.78.188", "172.217.78.188",
        "209.85.144.188",
    ],
    "alt3-mtalk.google.com": [
        "172.253.135.188", "142.250.101.188", "192.179.30.188", "142.250.101.188", "172.217.78.188", "172.217.78.188", "172.253.135.188", "142.250.101.188", "192.179.30.188", "142.250.101.188", "142.250.101.188",
        "108.177.11.188",
    ],
    "alt4-mtalk.google.com": [
        "173.194.42.188", "172.253.145.188", "172.217.216.188", "192.179.30.188", "142.250.101.188", "142.250.101.188", "173.194.42.188", "172.217.216.188", "172.217.216.188", "192.179.30.188",
        "192.178.218.188",
    ],
    "alt5-mtalk.google.com": [
        "142.251.96.188", "172.217.216.188", "172.253.145.188", "172.217.216.188", "192.179.30.188", "192.179.30.188", "142.251.96.188", "172.253.145.188", "172.253.145.188", "172.217.216.188", "172.217.216.188",
        "64.233.178.188",
    ],
    "alt6-mtalk.google.com": [
        "142.250.100.188", "173.194.42.188", "172.253.135.188", "172.253.145.188", "172.217.216.188", "172.217.216.188", "142.250.100.188", "172.253.145.188", "172.253.145.188",
        "192.178.213.188",
    ],
    "alt7-mtalk.google.com": [
        "172.253.149.188", "172.253.135.188", "173.194.42.188", "172.253.135.188", "172.253.145.188", "172.253.145.188", "172.253.149.188", "173.194.42.188", "172.253.135.188",
        "172.253.116.188",
    ],
    "alt8-mtalk.google.com": [
        "172.253.149.188", "173.194.42.188", "142.251.96.188", "173.194.42.188", "172.253.135.188", "172.253.135.188", "172.253.149.188", "142.251.96.188", "142.251.96.188", "173.194.42.188", "173.194.42.188",
        "192.178.223.188",
    ],
    "dl.google.com": [
        "142.251.40.110", "120.253.255.97",
        "142.251.146.7", "142.251.145.7", "142.251.148.7", "192.178.41.7", "192.178.40.7", "142.251.149.7", "142.251.147.7", "142.251.144.7",
        "192.178.40.7", "192.178.41.7", "142.251.148.7",
        "172.253.118.91", "172.253.118.136", "172.253.118.93", "172.253.118.190",
        "74.125.200.136", "74.125.200.190", "74.125.200.93", "74.125.200.91",
        "142.250.31.93",
    ],
    "dl.l.google.com": [
        "142.250.101.91", "142.250.101.93", "142.250.101.190", "142.250.101.136",
        "120.253.253.161",
        "142.251.24.190", "142.251.24.93", "142.251.24.91", "142.251.24.136",
        "142.250.198.174",
        "74.125.68.91", "74.125.68.136", "74.125.68.93", "74.125.68.190",
        "74.125.68.91", "74.125.68.190", "74.125.68.93", "74.125.68.136",
        "142.250.141.136", "142.250.141.190", "142.250.141.91", "142.250.141.93",
        "172.217.209.91", "172.217.209.136", "172.217.209.190", "172.217.209.93",
        "172.217.211.190", "172.217.211.93", "172.217.211.91", "172.217.211.136",
        "108.177.125.91", "108.177.125.93", "108.177.125.136", "108.177.125.190",
        "108.177.97.91", "108.177.97.190", "108.177.97.136", "108.177.97.93",
        "142.250.31.136",
    ],
    "mobile-gtalk.l.google.com": [
        "74.125.137.188", "64.233.187.188", "172.217.221.188", "64.233.189.188", "142.251.12.188", "172.217.194.188", "142.250.101.188", "64.233.188.188", "64.233.189.188", "173.194.174.188", "74.125.203.188",
        "142.251.170.188", "142.251.157.188", "142.251.179.188", //"192.178.155.188", "172.253.63.1888",
    ],
    "alt1.mobile-gtalk.l.google.com": [
        "172.217.216.188", "142.250.101.188", "172.217.78.188", "192.179.26.188", "192.178.230.188", "192.178.230.188", "172.217.216.188", "192.179.26.188", "192.179.26.188",
        "173.194.43.188",
    ],
    "alt3.mobile-gtalk.l.google.com": [
        "142.250.101.188", "172.253.135.188", "172.217.216.188", "192.179.30.188", "142.250.101.188", "172.217.78.188", "172.253.135.188", "142.250.101.188", "192.179.30.188", "142.250.101.188",
        "142.250.101.188",
    ],
    "alt5.mobile-gtalk.l.google.com": [
        "142.251.96.188", "172.217.216.188", "172.253.145.188", "172.217.216.188", "192.179.30.188", "142.251.96.188", "172.217.216.188", "172.217.216.188",
        "172.253.145.188",
    ],
    "alt7.mobile-gtalk.l.google.com": [
        "192.179.25.188", "142.251.96.188", "173.194.42.188", "172.253.135.188", "192.179.25.188", "172.253.135.188",
        "172.253.135.188",
    ],
    "alt2.mobile-gtalk4.l.google.com": [
        "172.253.145.188", "172.217.78.188", "142.250.101.188", "172.217.78.188", "192.179.26.188", "192.179.26.188", "172.253.145.188", "142.250.101.188", "142.250.101.188", "172.217.78.188",
        "172.217.78.188",
    ],
    "alt4.mobile-gtalk4.l.google.com": [
        "173.194.42.188", "172.253.145.188", "192.179.30.188", "142.250.101.188", "173.194.42.188", "192.179.30.188", "192.179.30.188",
        "192.178.231.188",
    ],
    "alt6.mobile-gtalk4.l.google.com": [
        "142.250.100.188", "172.253.145.188", "172.253.135.188", "172.253.145.188", "172.217.216.188", "142.250.100.188", "172.253.145.188", "172.253.145.188",
        "172.253.145.188",
    ],
    "alt8.mobile-gtalk4.l.google.com": [
        "172.253.149.188", "142.250.100.188", "142.251.96.188", "173.194.42.188", "172.253.135.188", "172.253.149.188", "142.251.96.188", "173.194.42.188",
        "142.251.96.188",
    ],
};
Units.google_fcm = {
    "rule-providers": {
        google_fcm: { type: "inline", behavior: "domain", payload: [
            "+.mobile-gtalk.l.google.com",
            "+.mobile-gtalk4.l.google.com",
        ]},
    },
    "rules": [
        "RULE-SET,      google_fcm,         GOOGLE_FCM",
        "GEOSITE,       googlefcm,          GOOGLE_FCM",
    ],
    "proxy-groups": [{ name: "GOOGLE_FCM", proxies: "DIRECT" }],
    override: (config) => { config.hosts = { ...config.hosts, ...google_fcm_hosts }; },
};

Units.google = {
    "rules": [
        "GEOSITE,       google,             GOOGLE",
        "GEOIP,         google,             GOOGLE,          no-resolve",
    ],
    "proxy-groups": [{ name: "GOOGLE" }],
};

Units.twitter = {
    "rules": [
        "GEOSITE,       twitter,            TWITTER",
        "GEOIP,         twitter,            TWITTER,         no-resolve",
    ],
    "proxy-groups": [{ name: "TWITTER" }],
    override: (config) => addNameserverPolicy(config, { "+.twimg.com": proxy_dns }),
};

const twitter_media_hosts = {
    "pbs.twimg.com": [
        "146.75.112.159", "140.248.164.159", "199.232.112.159", "172.64.150.129", "104.18.37.127", "146.75.44.159", "151.101.72.159", "199.232.160.159", "151.101.72.159",
    ],
    "video.twimg.com": [
        "104.18.36.146", "172.64.151.110", "140.248.164.158", "199.232.112.158", "140.248.128.158", "104.18.36.146", "172.64.151.110",
    ],
};

Units.twitter_media = {
    "rules": [
        "DOMAIN,        video.twimg.com,    TWITTER_MEDIA",
        "DOMAIN,        pbs.twimg.com,      TWITTER_MEDIA",
    ],
    "proxy-groups": [{ name: "TWITTER_MEDIA", proxies: "RELAY" }],
    override: (config) => { config.hosts = { ...config.hosts, ...twitter_media_hosts }; },
}

Units.telegram = {
    "rules": [
        "GEOSITE,       telegram,           TELEGRAM",
        "GEOIP,         telegram,           TELEGRAM,        no-resolve",
    ],
    "proxy-groups": [{ name: "TELEGRAM" }],
};

Units.discord = {
    "rules": ["GEOSITE,       discord,            DISCORD"],
    "proxy-groups": [{ name: "DISCORD" }],
    override: (config) => addNameserverPolicy(config, { "cdn.discordapp.com": proxy_dns }),
};

Units.discord_media = {
    "rule-providers": {
        discord_media: { type: "inline", behavior: "classical", payload: [
        "DOMAIN,cdn.discordapp.com",
        "DOMAIN-REGEX,(media|images)[\\w-]*.discordapp.net",
        ]},
    },
    "rules": ["RULE-SET,      discord_media,      DISCORD_MEDIA"],
    "proxy-groups": [{ name: "DISCORD_MEDIA", proxies: "RELAY" }],
};

Units.apple_cn = {
    "rules": ["GEOSITE,       apple-cn,           APPLE_CN"],
    "proxy-groups": [{ name: "APPLE_CN", proxies: "DIRECT" }],
},
Units.apple = {
    "rules": [
        "GEOSITE,       apple,              APPLE",
        "GEOSITE,       apple-intelligence, APPLE",
    ],
    "proxy-groups": [{ name: "APPLE" }],
};

Units.non_jp = {
    "rule-providers": {
        non_jp: { type: "inline", behavior: "domain", payload: [
            "+.hinative.com",
            "+.game8.jp",
            "+.kotobank.jp",
        ]},
    },
    "rules": ["RULE-SET,      non_jp,             NON_JP"],
    "proxy-groups": [{ name: "NON_JP", proxies: "(LBRR SG|LBRR HK)" }],
};

Units.jp = {
    "rule-providers": {
        jp_domain:  { type: "http", behavior: "domain",    format: "text", url: "https://raw.githubusercontent.com/itzXian/C.C./refs/heads/master/rules/jp_domain.txt" },
        jp_geosite: { type: "http", behavior: "classical", format: "text", url: "https://raw.githubusercontent.com/itzXian/C.C./refs/heads/master/rules/jp_geosite.txt" },
    },
    "rules": [
        "RULE-SET,      jp_domain,          JP",
        "RULE-SET,      jp_geosite,         JP",
        "GEOIP,         JP,                 JP,              no-resolve",
    ],
    "proxy-groups": [{ name: "JP", proxies: "JP" }],
};

Units.non_cn = {
    "rules": ["GEOSITE,       geolocation-!cn,    NON_CN"],
    "proxy-groups": [{ name: "NON_CN" }],
};

Units.cn = {
    "rules": [
        "GEOSITE,       private,            CN",
        "GEOSITE,       CN,                 CN",
        "GEOIP,         private,            CN",
        "GEOIP,         CN,                 CN",
    ],
    "proxy-groups": [{ name: "CN", proxies: "DIRECT", url: "https://connect.rom.miui.com/generate_204" }],
    override: (config) => addNameserverPolicy(config, { "GEOSITE:cn": direct_dns }),
};

Units.final = {
    "rules": ["MATCH,                             FINAL"],
    "proxy-groups": [{ name: "FINAL" }],
};

Units.tiktok = {
    "rules": [
        "GEOSITE,       tiktok,             TIKTOK",
        "GEOSITE,       bytedance@!cn,      TIKTOK",
    ],
    "proxy-groups": [{ name: "TIKTOK" }],
};

const tailscale_proxy_providers = {
    type: "inline",
    "health-check": {
        enable: true,
        url: "https://hello.ts.net",
        "expected-status": "200/204/302",
        timeout: 3000,
        interval: 1800,
    },
    payload: [
        {
            name:       "Tailscale",
            type:       "tailscale",
            hostname:   "mihomo",
            "auth-key": "tskey-blabla",
            "state-dir": "./tailscale", // requie an unique dir name per tailscale node
        },
    /*
        {
            name:       "Tailscale as Exit Node",
            type:       "tailscale",
            hostname:   "mihomo",
            "auth-key": "tskey-blabla2",
            "exit-node": "100.110.120.130",
            "exit-node-allow-lan-access": true,
            "dialer-proxy": "RELAY",
            "state-dir": "./tailscale-as-exit-node", // requie an unique dir name per tailscale node
        },
    */
    ],
};
const tailscale_override_tips = `################
    dns: {
        "fake-ip-filter-mode": "blacklist",
        "fake-ip-filter": [
            "GEOSITE,private"
        ]
    }
    ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
    May prevent tailscale from connecting to other tailscale nodes
################`;
const tailscale_override = (config) => {
    if (!config?.dns) return; // dns not set
    config.dns["fake-ip-filter"] = config.dns["fake-ip-filter"] || [];
    const fake_ip_filter      = config.dns["fake-ip-filter"];
    const fake_ip_filter_mode = config.dns?.["fake-ip-filter-mode"];
    if      (fake_ip_filter_mode === "rule")      { fake_ip_filter.unshift("RULE-SET,tailscale,fake-ip"); }
    else if (fake_ip_filter_mode === "whitelist") { fake_ip_filter.unshift("RULE-SET,tailscale"); }
    else                                          { console.log(tailscale_override_tips); }
};
Units.tailscale = {
    "rule-providers": {
        tailscale: { type: "inline", behavior: "domain", payload: [
            "*.ts.net",
            "*.*.ts.net",
        ]},
    },
    "rules": [
        // https://tailscale.com/docs/reference/ip-pool
        "IP-CIDR,       100.64.0.0/10,      TAILSCALE,       no-resolve",
        "RULE-SET,      tailscale,          TAILSCALE",
    ],
    "proxy-groups": [{ name: "TAILSCALE", url: "https://hello.ts.net", proxies: [], use: ["tailscale"] }],
    override: (config) => tailscale_override(config),
    overrideFinal: (config) => Object.assign(config["proxy-providers"], { tailscale: tailscale_proxy_providers }),
};

const Icons = {
    github:  (name) => `https://raw.githubusercontent.com/blackmatrix7/ios_rule_script/refs/heads/master/icon/color/${name}.png`,
    favicon: (url)  => `https://t2.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=${url}&size=256`,
    get(name) { return this.ios?.[name] || this.old?.[name] },
};
Icons.old = {
    _EXIT: "https://upload.wikimedia.org/wikipedia/commons/f/f2/Send_icon.svg",
    RELAY: "https://upload.wikimedia.org/wikipedia/commons/3/3a/Noto_Emoji_v2.034_1f517.svg",
    SELECTOR: "https://upload.wikimedia.org/wikipedia/commons/8/84/Noto_Emoji_v2.034_1f4cc.svg",
    HOYO_PROXY: Icons.favicon("https://hoyoverse.com"),
    HOYO_DIRECT: Icons.favicon("https://hoyoverse.com"),
    RIDDLE_MASTER_ASSISTANT: Icons.favicon("https://e-hentai.org"),
    EHENTAI: Icons.favicon("https://e-hentai.org"),
    EHENTAI_MEDIA: Icons.favicon("https://e-hentai.org"),
    WATERFOX: "https://www.waterfox.com/_astro/app-icon.CPYA1KFh.png",
    APPLE: "https://upload.wikimedia.org/wikipedia/commons/8/84/Apple_Computer_Logo_rainbow.svg",
    APPLE_CN: "https://upload.wikimedia.org/wikipedia/commons/8/84/Apple_Computer_Logo_rainbow.svg",
    NON_JP: "https://upload.wikimedia.org/wikipedia/commons/4/45/Wikimania2019_flower_icon.svg",
    JP: "https://upload.wikimedia.org/wikipedia/commons/5/54/Noto_Emoji_v2.034_1f338.svg",
    NON_CN: "https://upload.wikimedia.org/wikipedia/commons/e/e0/Noto_Emoji_v2.034_1f31f.svg",
    CN: "https://upload.wikimedia.org/wikipedia/commons/8/8b/Noto_Emoji_v2.034_2b50.svg",
    FINAL: "https://upload.wikimedia.org/wikipedia/commons/2/2c/Emoji_u1f52f.svg",
};
Icons.ios = {
    //EXIT: "",
    //RELAY: "",
    //SELECTOR: "",
    TAILSCALE: "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/00/3e/bf/003ebf6e-1348-c7e2-ce3a-3d8109f67d51/Placeholder.mill/400x400bb-75.webp",
    CHROMIUM: "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/1d/8a/f0/1d8af0cf-38d6-ab20-69ba-288f81d1088f/Placeholder.mill/400x400Icon.ApSiOS01-75.webp",
    EDGE: "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/10/98/28/10982858-b74e-c17e-3c05-ac17732f0898/Placeholder.mill/400x400Icon.ApSiOS01-75.webp",
    FIREFOX: "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/2a/99/88/2a99882a-42d9-3741-43b7-ec121913935e/Placeholder.mill/400x400bb-75.webp",
    QUETTA: "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/48/45/ca/4845cac1-dd89-fc30-3c08-652f2aed934c/Placeholder.mill/400x400bb-75.webp",
    TOR: "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/56/fc/65/56fc6597-5a25-ed55-544e-43095013946f/Placeholder.mill/400x400bb-75.webp",
    VIA: "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/4f/90/e3/4f90e32c-7139-fad9-a48c-47b5e7ef219e/AppIcon-0-0-1x_U007emarketing-0-8-0-0-85-220.png/400x400ia-75.webp",
    VIVALDI: "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/17/9c/c6/179cc6bb-8b38-d9c9-a129-813d7ac70f91/Placeholder.mill/400x400Icon.ApSiOS01-75.webp",
    YANDEX: "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/9d/2b/46/9d2b4610-0bd1-d3c3-bb41-0edfc68723ae/Placeholder.mill/400x400bb-75.webp",
    DOWNLOADER: "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/d9/92/7d/d9927d0e-9eba-0922-dbb6-d0b8eaf82aa4/Placeholder.mill/400x400ia-75.webp",
    BITTORRENT: "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/68/c2/8c/68c28c11-4ffa-1fae-c42b-204b17cf3400/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/400x400ia-75.webp",
    //HOYO_PROXY: "",
    HOYO_ETC_YS: "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/50/ce/30/50ce3066-8581-7fd7-0522-387c55f84f32/Placeholder.mill/400x400Icon.ApSiOS01-75.webp",
    //HOYO_DIRECT: "",
    HOYO_ETC_GI: "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/50/ce/30/50ce3066-8581-7fd7-0522-387c55f84f32/Placeholder.mill/400x400Icon.ApSiOS01-75.webp",
    SBCZ: "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/10/5f/0e/105f0e8f-7942-0fde-c2e0-79345827aa58/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/400x400ia-75.webp",
    //RIDDLE_MASTER_ASSISTANT: "",
    //EHENTAI: "",
    //EHENTAI_MEDIA: "",
    AD: "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/6a/81/8f/6a818fb6-1521-2a89-60cd-07239c6230ad/Placeholder.mill/400x400ia-75.webp",
    PIXIV: "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/7e/6e/d7/7e6ed73e-6d98-574e-56ff-91d9b46615eb/Placeholder.mill/400x400ia-75.webp",
    DEEPSEEK: "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/6a/98/78/6a98783d-d44c-0622-e941-302c2f8b4ca5/Placeholder.mill/400x400Icon.ApSiOS01-75.webp",
    AI: "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/85/eb/b3/85ebb3df-5d4c-7216-ea4f-919fe9987cad/Placeholder.mill/400x400bb-75.webp",
    STEAM: "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/7b/be/a9/7bbea9f7-8f0a-19e4-8c04-0cd7d8aab7ff/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/400x400ia-75.webp",
    STEAM_CN: "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/7b/be/a9/7bbea9f7-8f0a-19e4-8c04-0cd7d8aab7ff/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/400x400ia-75.webp",
    GITHUB: "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/d0/5f/bb/d05fbb11-a1e2-795d-af2f-5e48b13949bb/Placeholder.mill/400x400ia-75.webp",
    MICROSOFT: "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/a3/b2/f9/a3b2f994-953b-3d78-52ec-392a4ada4114/Placeholder.mill/400x400ia-75.webp",
    YOUTUBE: "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/a6/09/6b/a6096b82-e4ed-4213-e7d9-1a7882b6146e/Placeholder.mill/400x400ia-75.webp",
    GOOGLE_MEDIA: "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/77/05/af/7705af6e-4b3e-f2d9-c68f-779f0d7c1a86/Placeholder.mill/400x400ia-75.webp",
    GOOGLE: "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/77/05/af/7705af6e-4b3e-f2d9-c68f-779f0d7c1a86/Placeholder.mill/400x400ia-75.webp",
    GOOGLE_FCM: "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/77/05/af/7705af6e-4b3e-f2d9-c68f-779f0d7c1a86/Placeholder.mill/400x400ia-75.webp",
    //APPLE: "",
    //APPLE_CN: "",
    TWITTER: "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/31/4e/98/314e9863-7df7-236f-4159-0fb7f28e2b23/Placeholder.mill/400x400ia-75.webp",
    TWITTER_MEDIA: "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/31/4e/98/314e9863-7df7-236f-4159-0fb7f28e2b23/Placeholder.mill/400x400ia-75.webp",
    TELEGRAM: "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/d2/0c/9b/d20c9b91-830b-cc6c-aacd-8ab622116e39/Placeholder.mill/400x400ia-75.webp",
    DISCORD: "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/db/29/bc/db29bc45-4500-e891-cd9e-5ac441798ea0/Placeholder.mill/400x400bb-75.webp",
    DISCORD_MEDIA: "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/db/29/bc/db29bc45-4500-e891-cd9e-5ac441798ea0/Placeholder.mill/400x400bb-75.webp",
    TIKTOK: "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/19/43/1b/19431ba4-7ac5-7e31-e6f3-ea5dcd4e419c/Placeholder.mill/400x400ia-75.webp",
    //NON_JP: "",
    //JP: "",
    //NON_CN: "",
    //CN: "",
    //FINAL: "",
};
Units.addIcons = { overrideFinal: (config) => config["proxy-groups"].forEach(g => g.icon = g.icon ?? Icons.get(g.name)) };

const shortProxyNames_replacement = [
    { pattern: "[-： :]", target: "" },
    { pattern: "(.*)(专线)(.*)", target: "$1$3 " },
    { pattern: "(.*?)([.0]*[1-9])[倍xX✕✖⨉](.*)", target: "$1$3 x $2" },
    { pattern: "[\\u4e00-\\u9fa5]", target: "" },
    ...Object.entries(Filter).map(([k, v]) => ({ pattern: v, target: k.toUpperCase() })),
];
const shortProxyNames_overrideFinal = (config) => {
    for (const v of Object.values(config["proxy-providers"])) {
        if(!v?.["override"]) { v["override"] = {} };
        v["override"]["proxy-name"] = shortProxyNames_replacement;
    }
};
Units.shortProxyNames = { overrideFinal: (config) => { shortProxyNames_overrideFinal(config) } };

const applyConfig = (config, options = []) => {
    const merged = {
        "rule-providers": {/* unit1["rule-providers"], unit2["rule-providers"]... */},
        rules:            [/* unit1.rules, unit2.rules...*/],
        "sub-rules":      {},
        "proxy-groups":   [],
        override:         [],
        overrideFinal:    [],
    };

    for (const option of options) {
        if (Units[option]) { mergeInto(merged, Units[option]); }
        else { console.warn(`[applyConfig] Unknown option: "${option}"`); }
    }

    merged.override.forEach(fn => fn(config));

    const base = buildProxiesGroupsProviders(config.proxies, config["proxy-providers"]);
    merged["proxy-providers"] = base.prebuiltProviders;
    merged["proxy-groups"] = merged["proxy-groups"].map(g => {
        const group = buildGroup({ ...g, type: "select", hidden: false });
        if (!Array.isArray(group.proxies)) {
            group["default-selected"] = base.prebuiltProxies.prefer(group.proxies);
            group.proxies = base.prebuiltProxies.default;
            group["include-all"] = group?.["include-all"] || true;
        }
        return group;
    });
    merged["proxy-groups"].unshift(...base.prebuiltGroups);

    Object.keys(merged).forEach(key => { if (!key.includes("override")) config[key] = merged[key] });
    merged.overrideFinal.forEach(fn => fn(config))
};

/* ========== Entry Point ========== */
const main = (config) => {
    applyConfig(config, options);
    return config;
};

const isNode = typeof process !== "undefined" && !!process.versions?.node;
if (isNode) module.exports = { main, applyConfig, Units, buildCommonSubRules };
