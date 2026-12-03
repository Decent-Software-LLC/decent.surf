class ShareSpot extends HTMLElement {
  connectedCallback() {
    if (this.shadowRoot) return;

    const root = this.attachShadow({ mode: "open" });
    root.innerHTML = `
      <style>
        :host { display:inline-flex; margin:0; }
        button { display:inline-grid; width:.82em; height:.82em; padding:0; border:0; color:inherit; background:transparent; cursor:pointer; font:inherit; place-items:center; }
        button:hover { color:#147da1; }
        button:focus-visible { border-radius:.12em; outline:3px solid rgb(20 125 161/.25); outline-offset:3px; }
        svg { display:block; width:100%; height:100%; overflow:visible; }
      </style>
      <button type="button" aria-label="Share this surf spot" title="Share this surf spot">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="m5 12 14-8M5 12l14 8" fill="none" stroke="currentColor" stroke-width="2.4"/>
          <g fill="currentColor">
            <circle cx="5" cy="12" r="4"/>
            <circle cx="19" cy="4" r="4"/>
            <circle cx="19" cy="20" r="4"/>
          </g>
        </svg>
      </button>`;

    root.querySelector("button").addEventListener("click", () => this.share());
  }

  async share() {
    const heading = this.closest("h1");
    const title = this.getAttribute("spot-name") || heading?.childNodes[0]?.textContent?.trim() || document.title;
    const url = new URL(this.getAttribute("share-url") || location.href, location.href);
    const data = { title: `${title} Surf Conditions — decent.surf`, text: `Check the surf conditions at ${title}.`, url: url.href };

    try {
      if (navigator.share) {
        await navigator.share(data);
      } else {
        await navigator.clipboard.writeText(data.url);
        this.feedback("Link copied");
      }
    } catch (error) {
      if (error.name !== "AbortError") this.feedback("Unable to share");
    }
  }

  feedback(message) {
    const button = this.shadowRoot.querySelector("button");
    const original = button.getAttribute("aria-label");
    button.setAttribute("aria-label", message);
    button.title = message;
    window.setTimeout(() => {
      button.setAttribute("aria-label", original);
      button.title = original;
    }, 1800);
  }
}

customElements.define("share-spot", ShareSpot);
