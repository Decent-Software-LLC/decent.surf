import { Map as GlobeMap, Marker, NavigationControl, setWorkerUrl } from "/assets/vendor/maplibre/maplibre-gl.mjs";
import { SPOTS } from "/lib/spots.mjs";
import { internationalSpots } from "/lib/international-spots.mjs";
import "/components/surf-conditions.js?v=9";
import "/components/share-spot.js?v=6";

const spots = [
  ...Object.entries(SPOTS).map(([slug, spot]) => ({ slug, ...spot })),
  ...internationalSpots.map(([name, place, , latitude, longitude, , slug]) =>
    ({ name, place, latitude, longitude, slug }))
];
const dialog = document.querySelector("#spot-dialog");
const widgetSlot = document.querySelector("#spot-conditions");
const status = document.querySelector("#map-status");
const spotZoom = 10;
const mapHash = (spot) => `#spot-${spot.slug}`;
const linkedSpot = () => spots.find((spot) => mapHash(spot) === window.location.hash);

function showSpot(spot) {
  document.querySelector("#spot-name").textContent = spot.name;
  document.querySelector("#spot-place").textContent = spot.place;
  document.querySelector("#spot-page").href = `/spots/${spot.slug}/#forecast-heading`;
  const share = document.querySelector("#spot-share");
  share.setAttribute("spot-name", spot.name);
  share.setAttribute("share-url", `/map/${mapHash(spot)}`);

  const widget = document.createElement("surf-conditions");
  widget.setAttribute("spot", spot.name);
  widget.setAttribute("latitude", spot.latitude);
  widget.setAttribute("longitude", spot.longitude);
  widgetSlot.replaceChildren(widget);
  dialog.showModal();
}

dialog.addEventListener("close", () => {
  widgetSlot.replaceChildren();
});

function showMapError() {
  status.hidden = false;
  status.textContent = "The globe couldn’t load. Open Spot List to browse surf spots.";
}

try {
  setWorkerUrl("/assets/vendor/maplibre/maplibre-gl-worker.mjs");
  const initialSpot = linkedSpot();
  const map = new GlobeMap({
    container: "map",
    style: "https://tiles.openfreemap.org/styles/liberty",
    center: initialSpot ? [initialSpot.longitude, initialSpot.latitude] : [-35, 23],
    zoom: initialSpot ? spotZoom : 1.4
  });
  function focusSpot(spot) {
    map.jumpTo({ center: [spot.longitude, spot.latitude], zoom: Math.max(map.getZoom(), spotZoom) });
  }
  window.addEventListener("hashchange", () => {
    const spot = linkedSpot();
    if (spot) focusSpot(spot);
  });
  map.addControl(new NavigationControl(), "bottom-right");
  const mapContainer = map.getContainer();
  const updatePinLabels = () => {
    mapContainer.classList.toggle("show-pin-labels", map.getZoom() >= 6);
  };
  map.on("zoom", updatePinLabels);
  updatePinLabels();
  map.on("error", () => {
    if (!map.isStyleLoaded()) showMapError();
  });
  map.on("style.load", () => {
    map.setProjection({ type: "globe" });
    for (const layer of map.getStyle().layers) {
      if (layer.type === "symbol") map.setLayoutProperty(layer.id, "visibility", "none");
      if (layer.type === "background") map.setPaintProperty(layer.id, "background-opacity", 1);
    }
  });
  map.once("load", () => {
    status.hidden = true;
    for (const spot of spots) {
      const pin = document.createElement("a");
      pin.href = mapHash(spot);
      pin.className = "surf-pin";
      pin.setAttribute("aria-label", `View conditions for ${spot.name}, ${spot.place}`);
      const icon = new Image();
      icon.src = "/assets/images/decent-board-footer.png";
      icon.alt = "";
      const label = document.createElement("span");
      label.textContent = spot.name;
      pin.append(icon, label);
      pin.addEventListener("click", (event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        if (window.location.hash !== pin.hash) history.pushState(null, "", pin.hash);
        focusSpot(spot);
        showSpot(spot);
      });
      new Marker({ element: pin, anchor: "bottom", opacityWhenCovered: 0 })
        .setLngLat([spot.longitude, spot.latitude])
        .addTo(map);
    }
  });
} catch (error) {
  console.error(error);
  showMapError();
}
