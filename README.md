# **QuokkaJS** 🦘

**QuokkaJS** is a modern, feature-rich library inspired by **jQuery**, built with **TypeScript**. It aims to provide a robust, modular, and developer-friendly set of utilities for DOM manipulation, storage access, async helpers, and more, while leveraging TypeScript for type safety and modern JavaScript features. Published on npm as `quokka-toolkit`.

---

## **Vision**

The goal of QuokkaJS is to provide a **lightweight**, **modular**, and **type-safe** alternative to jQuery for modern web development. It offers a fluent API for DOM manipulation, utilities for working with storage and async operations, and a plugin system for extensibility.

---

## **Planned Features**

Here’s what we’re planning to build:

### **Core Features**

- **DOM Manipulation**: Select and manipulate DOM elements with a chainable API.

- **Event Handling**: Easily attach and detach event listeners.

- **Storage Utilities**: Simplify access to `localStorage` and `sessionStorage`.

- **Async Utilities**: Handle asynchronous operations with built-in helpers.


### **Advanced Features**

- **Animation Utilities**: Add support for basic animations (e.g., fade, slide).

- **Plugin System**: Allow developers to extend QuokkaJS with custom plugins.

- **TypeScript Support**: Fully typed for better developer experience and type safety.


---

## **Why QuokkaJS?**

- **Modern**: Built with TypeScript and modern JavaScript features.

- **Modular**: Import only the modules you need to keep your bundle size small.

- **Type-Safe**: Leverage TypeScript’s type system to catch errors early.

- **Extensible**: Add custom functionality through plugins.

## **Getting Started**

Install from npm:

```bash
npm install quokka-toolkit
```

Quick usage:

```ts
import { $, Core } from "quokka-toolkit";

// Select elements
const items = $(".item");

// Chain DOM helpers
items.addClass("active").hide().fadeIn();
```

## Individual module imports

```ts
import { Chrono } from "quokka-toolkit/chrono";
import { Storage } from "quokka-toolkit/storage";
```

Delegated event handlers support dynamic descendants, namespaces, and listener options; see [events and delegation](docs/modules/eventManager.md).

ESM and CommonJS module entries include matching declarations. See [package imports and browser requirements](docs/package-imports.md) for all entries, lazy storage access, and package validation.

## Form utilities

```ts
import { Forms } from "quokka-toolkit/forms";

const form = document.querySelector<HTMLFormElement>("#profile");
if (form) {
  Forms.populate(form, { displayName: "Ada", newsletter: true });
  const data = Forms.serialize(form);
  const { valid, errors } = Forms.validate(form);
}
```

See [form utilities](docs/modules/forms.md) for native serialization, explicit field parsing, setter events, validation, and focused browser tests.

## Observer helpers

```ts
import { Observers } from "quokka-toolkit/observers";

const stop = Observers.visibility(document.querySelectorAll(".card"), entry => {
  if (entry.isIntersecting) entry.target.classList.add("visible");
}, { once: true });
```

Call `stop()` when disposing the owning UI. See [observer helpers](docs/modules/observers.md) for resize/mutation callbacks, native options, AbortSignal, and cleanup.

## JavaScript baseline

Published JavaScript uses an ES2020 syntax baseline with modern ESM and CommonJS entries. Older engines need consumer-side transpilation. See the [TypeScript and JavaScript conventions](docs/TypeScript%20Style%20Guide.md) for syntax choices, linting, and the preserved browser-global IIFE binding.

## **Local Development (For Contributors)**

### **1. Clone the Repository**

```bash
gh repo clone UmutAkturk14/QuokkaJS
cd QuokkaJS
```

### **2. Install Dependencies**

```bash
npm install
```

### **3. Install ESLint**

The project uses ESLint to enforce coding standards. Make sure that you're able to use it. ESLint extension use is advised.

```bash
npm run lint
```

### **4. Build the Project**

Compile the TypeScript code and listen for change:

```bash
npm run dev
```

## **Coding Standards**

QuokkaJS follows strict coding standards to ensure consistency and maintainability. Please refer to the [Style Guide](https://github.com/UmutAkturk14/QuokkaJS/blob/planning/roadmap/docs/TypeScript%20Style%20Guide.md) for detailed guidelines on code formatting, type annotations, and best practices.

---

## **How to Contribute**

We welcome contributions from the community! If you'd like to contribute to QuokkaJS, please follow these steps:

1. Fork the repository.

2. Create a new branch for your feature or bugfix:
```bash
git switch -c feature/your-feature-name
```
3. Commit your changes:
```bash
git commit -m "Add your feature"
```
4. Push your branch:
```bash
git push origin feature/feature-name
```
5. Open a pull request and describe your changes.


Please ensure your code adheres to the project's [Style Guide](https://github.com/UmutAkturk14/QuokkaJS/blob/planning/roadmap/docs/TypeScript%20Style%20Guide.md) and includes appropriate tests.

## **Roadmap**

Check out the [Roadmap](https://github.com/UmutAkturk14/QuokkaJS/blob/planning/roadmap/docs/Roadmap/Roadmap.md) to see what’s planned for QuokkaJS and how you can help.

## **License**

QuokkaJS is licensed under the [MIT License](https://github.com/UmutAkturk14/QuokkaJS/blob/planning/roadmap/LICENSE).

## **Acknowledgments**

- Inspired by **jQuery** for its simplicity and ease of use.

- Built with **TypeScript** for type safety and modern JavaScript features.

- Powered by **ESLint** for enforcing coding standards.


---

## **Contact**

For questions or feedback, please open an issue on [GitHub](https://github.com/UmutAkturk14/QuokkaJS/issues) or reach out to the maintainers.

---

This version of the `README.md` reflects the **work-in-progress** nature of QuokkaJS and focuses on the **vision**, **planned features**, and **contributor guidelines**. Let me know if you need further adjustments! 🚀
