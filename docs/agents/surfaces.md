# Cover every surface

A change often works where it was tested and is missing elsewhere. Before calling it done, go through the lines that apply and report any you left out:

- **Appearance:** light and dark themes, a custom theme, and Performance Mode (`performance:` variant).
- **Input and size:** phone width, touch, keyboard and screen reader names.
- **Navigation:** a direct load and in-app navigation, including links with a hash or query.
- **Data:** a player without the data, a private API setting, a missing username, and a slow or failing backend. Loading, empty and error states each need a design.
- **Search:** the homepage search and the search menu. New pages go in `CommandPagesGroup.svelte`, new settings in both the settings panel and `CommandSettingsGroup.svelte`.
- **Stats sections:** the section list and its data keys in `src/lib/sections/constants.ts`, plus visitors with a saved section order.
- **Sharing:** page title, description, link preview (`SEO.svelte`), the stats card image and the sitemap.
- **Saved preferences:** older saved data must still load. Stable and beta share one origin, so both read the same local storage.
- **Shared logic:** search for other copies of the logic you fix, then fix them all or use one shared version.
- **Reverse actions:** anything a visitor can add, hide or turn on needs a visible way back.
- **Policies:** new data collection or third parties may need the privacy policy, terms and CSP updated. Tell the user.
