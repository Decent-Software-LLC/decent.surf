import { Map as GlobeMap, Marker, NavigationControl, setWorkerUrl } from "/assets/vendor/maplibre/maplibre-gl.mjs";
import { SPOTS } from "/lib/spots.mjs";
import { internationalSpots } from "/lib/international-spots.mjs";
import "/components/surf-conditions.js?v=7";

const spots = [
  ...Object.entries(SPOTS).map(([slug, spot]) => ({ slug, ...spot })),
  ...internationalSpots.map(([name, place, , latitude, longitude, , slug]) =>
    ({ name, place, latitude, longitude, slug }))
];
const dialog = document.querySelector("#spot-dialog");
const widgetSlot = document.querySelector("#spot-conditions");
const status = document.querySelector("#map-status");

function showSpot(spot) {
  document.querySelector("#spot-name").textContent = spot.name;
  document.querySelector("#spot-place").textContent = spot.place;
  document.querySelector("#spot-page").href = `/spots/${spot.slug}/`;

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
  status.textContent = "The globe couldn’t load. Open List View to browse surf spots.";
}

try {
  setWorkerUrl("/assets/vendor/maplibre/maplibre-gl-worker.mjs");
  const map = new GlobeMap({
    container: "map",
    style: "https://tiles.openfreemap.org/styles/liberty",
    center: [-35, 23],
    zoom: 1.4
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
      const pin = document.createElement("button");
      pin.type = "button";
      pin.className = "surf-pin";
      pin.setAttribute("aria-label", `View conditions for ${spot.name}, ${spot.place}`);
      const icon = new Image();
      icon.src = "/assets/images/decent-board-footer.png";
      icon.alt = "";
      const label = document.createElement("span");
      label.textContent = spot.name;
      pin.append(icon, label);
      pin.addEventListener("click", () => showSpot(spot));
      new Marker({ element: pin, anchor: "bottom", opacityWhenCovered: 0 })
        .setLngLat([spot.longitude, spot.latitude])
        .addTo(map);
    }
  });
} catch (error) {
  console.error(error);
  showMapError();
}
