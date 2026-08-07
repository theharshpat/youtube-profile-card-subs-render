(() => {
  if (window.__YT_ALL_SUBS__) return console.log("[YT all subs] already installed");

  const API = "/youtubei/v1/account/get_profile_card";
  const state = window.__YT_ALL_SUBS__ = { last: null };

  const style = document.createElement("style");
  style.textContent = `
    .ytProfileInfoViewModelSubs{
      display:flex!important;flex-direction:column!important;align-items:stretch!important;
      width:100%!important;gap:2px!important;color:var(--yt-spec-text-primary,#f1f1f1)!important
    }
    .ytProfileInfoViewModelSubSection{width:100%!important;min-width:0!important}
    .yt-all-sub{
      display:flex!important;align-items:center!important;width:100%!important;min-width:0!important;
      min-height:48px!important;flex:0 0 auto!important;box-sizing:border-box!important;
      gap:12px!important;padding:6px 8px!important;border-radius:8px!important;
      color:var(--yt-spec-text-primary,#f1f1f1)!important;text-decoration:none!important;
      font:500 14px/20px Roboto,Arial,sans-serif!important
    }
    .yt-all-sub:link,.yt-all-sub:visited,.yt-all-sub:hover,.yt-all-sub:active{
      color:var(--yt-spec-text-primary,#f1f1f1)!important;text-decoration:none!important
    }
    .yt-all-sub:hover{background:var(--yt-spec-10-percent-layer,rgba(255,255,255,.1))!important}
    .yt-all-sub img{
      width:40px!important;height:40px!important;min-width:40px!important;flex:0 0 40px!important;
      border-radius:50%!important;object-fit:cover!important
    }
    .yt-all-sub span{
      flex:1 1 auto!important;min-width:0!important;white-space:normal!important;
      word-break:normal!important;overflow-wrap:break-word!important;
      color:var(--yt-spec-text-primary,#f1f1f1)!important
    }`;
  document.head.appendChild(style);

  const parse = json => {
    let subs = [];

    const walk = x => {
      if (!x || typeof x !== "object") return;
      if (Array.isArray(x.sharedSubscriptions) && x.sharedSubscriptions.length > subs.length)
        subs = x.sharedSubscriptions;
      Array.isArray(x) ? x.forEach(walk) : Object.values(x).forEach(walk);
    };

    walk(json);
    if (!subs.length) return null;

    const owner = json?.profileCard?.profileCardViewModel
      ?.profileIdentityInfo?.profileIdentityInfoViewModel?.channelDisplayName || null;

    const items = subs.map(x => {
      const vm = x?.sharedSubscriptionViewModel;
      const av = vm?.avatar?.avatarViewModel;
      if (!vm || !av) return null;

      const src = av.image?.sources || [];
      const cmd = av.endpoint?.innertubeCommand;
      const id = cmd?.browseEndpoint?.browseId;

      return {
        name: vm.channelName || "Unknown channel",
        id,
        url: cmd?.commandMetadata?.webCommandMetadata?.url || (id ? `/channel/${id}` : "#"),
        avatar: [...src].sort((a,b)=>(a.width||0)-(b.width||0))
          .find(x=>(x.width||0)>=88)?.url || src.at(-1)?.url || ""
      };
    }).filter(Boolean);

    return { owner, items };
  };

  const cardFor = owner => {
    const cards = [...document.querySelectorAll(
      "tp-yt-iron-dropdown yt-profile-card-view-model"
    )].filter(card => {
      const d = card.closest("tp-yt-iron-dropdown");
      return d && d.getAttribute("aria-hidden") !== "true" &&
        getComputedStyle(d).display !== "none";
    });

    if (!owner) return cards.at(-1) || null;

    return cards.find(card =>
      card.querySelector(".ytProfileIdentityInfoViewModelChannelName")
        ?.textContent?.trim() === owner
    ) || null;
  };

  const render = p => {
    if (!p?.items.length) return false;

    const card = cardFor(p.owner);
    const box = card?.querySelector(".ytProfileInfoViewModelSubs");
    if (!box) return false;

    const key = `${p.owner}|${p.items.map(x => x.id || x.name).join(",")}`;
    if (box.dataset.ytAllSubs === key) return true;

    box.replaceChildren(...p.items.map(x => {
      const a = document.createElement("a");
      const img = document.createElement("img");
      const name = document.createElement("span");

      a.className = "yt-all-sub";
      a.href = x.url;
      a.title = x.name;
      img.src = x.avatar;
      img.alt = "";
      name.textContent = x.name;
      a.append(img, name);
      return a;
    }));

    box.dataset.ytAllSubs = key;

    const heading = box.closest(".ytProfileInfoViewModelSubSection")
      ?.querySelector(".ytProfileInfoViewModelSectionTitle");

    if (heading) {
      heading.dataset.base ||= heading.textContent.trim() || "Subscriptions";
      heading.textContent = `${heading.dataset.base} (${p.items.length})`;
    }

    const menu = card.closest("ytd-multi-page-menu-renderer");
    const container = card.closest(".menu-container");

    if (menu) menu.style.maxHeight = "85vh";
    if (container) {
      container.style.maxHeight = "82vh";
      container.style.overflowY = "auto";
      container.style.overflowX = "hidden";
      container.style.overscrollBehavior = "contain";
    }

    console.table(p.items.map((x,i) => ({
      "#": i + 1, Channel: x.name, ChannelID: x.id, URL: x.url
    })));

    return true;
  };

  const handle = json => {
    const p = parse(json);
    if (!p) return;

    state.last = p;

    let tries = 0;
    const retry = () => render(p) || (++tries < 100 && setTimeout(retry, 50));
    retry();
  };

  const fetch0 = window.fetch;
  window.fetch = async function(...args) {
    const res = await fetch0.apply(this, args);
    const url = typeof args[0] === "string" ? args[0] : args[0]?.url;

    if (String(url).includes(API))
      res.clone().json().then(handle).catch(()=>{});

    return res;
  };

  const open0 = XMLHttpRequest.prototype.open;
  const send0 = XMLHttpRequest.prototype.send;

  XMLHttpRequest.prototype.open = function(method, url, ...rest) {
    this.__ytProfileCardURL = String(url);
    return open0.call(this, method, url, ...rest);
  };

  XMLHttpRequest.prototype.send = function(...args) {
    if (this.__ytProfileCardURL?.includes(API))
      this.addEventListener("loadend", () => {
        try {
          handle(this.responseType === "json" ? this.response : JSON.parse(this.responseText));
        } catch {}
      }, { once: true });

    return send0.apply(this, args);
  };

  let queued = false;
  new MutationObserver(() => {
    if (!state.last || queued) return;
    queued = true;
    queueMicrotask(() => {
      queued = false;
      render(state.last);
    });
  }).observe(document.documentElement, { childList: true, subtree: true });

  console.log("[YT all subs] installed ✓");
})();
