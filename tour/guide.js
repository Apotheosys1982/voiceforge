const views = {
  desktop: ["Voice-directed projects", "Select a project, prepare a command and review changes in a separate candidate. Each project keeps its own conversation."],
  search: ["Project search", "The local search narrowed the synthetic library to one matching project, ALPINE. A project switch preserves the pending instruction for review."],
  settings: ["Voice settings", "On your Mac, choose a voice, set the playback rate and decide whether listening resumes after speech. This tour plays no audio."],
  mobile: ["Compact layout", "The narrow view keeps the command composer in reach. Open the project drawer to change context. Local authentication is still required."]
};
for (const button of document.querySelectorAll("nav button")) {
  button.addEventListener("click", () => {
    const view = button.dataset.view;
    const [title, text] = views[view];
    for (const item of document.querySelectorAll("nav button"))
      item.setAttribute("aria-pressed", String(button === item));
    document.querySelector("#heading").textContent = title;
    document.querySelector("#detail").textContent = text;
    document.querySelector("#full").href = "/" + view + ".webp";
    const image = document.querySelector("#shot");
    image.alt = title + ". Open full screenshot.";
    image.src = "/" + view + ".webp";
  });
}
