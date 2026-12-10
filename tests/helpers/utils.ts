// Function to create an element with optional attributes
export function createElement(
  tag: string,
  options: { id?: string; className?: string; textContent?: string } = {},
  dataset?: Record<string, string>
): HTMLElement {
  const el: HTMLElement = document.createElement(tag);

  if (typeof options.id !== 'undefined') {
    el.id = options.id;
  }
  if (typeof options.className !== 'undefined') {
    el.className = options.className;
  }
  if (typeof options.textContent !== 'undefined') {
    el.textContent = options.textContent;
  }

  if (dataset) {
    Object.entries(dataset).forEach(([key, value]: [string, string]) => el.setAttribute(`data-${key}`, value));
  }

  return el;
}

// Function to set up the virtual DOM
export function setDOM(): {
  elements: {
    singleElement: HTMLElement;
    classElement1: HTMLElement;
    classElement2: HTMLElement;
    parentElement: HTMLElement;
    firstChild: HTMLElement;
    middleChild: HTMLElement;
    lastChild: HTMLElement;
  };
  } {
  document.body.innerHTML = "";

  const singleElement: HTMLElement = createElement("div", { id: "test" }, { test: "value", test2: "value2" });
  const classElement1: HTMLElement = createElement("div", { className: "test-class" });
  const classElement2: HTMLElement = createElement("div", { className: "test-class" });

  const parentElement: HTMLElement = createElement("div", { id: "parent" });
  const firstChild: HTMLElement = createElement("span", { className: "child", textContent: "First" });
  const middleChild: HTMLElement = createElement("span", { className: "child", textContent: "Middle" });
  const lastChild: HTMLElement = createElement("span", { className: "child", textContent: "Last" });
  const anotherElement: HTMLElement = createElement("span", { className: "test-child", textContent: "TestValue" });

  // Append elements
  document.body.appendChild(singleElement);
  document.body.appendChild(classElement1);
  document.body.appendChild(classElement2);

  parentElement.appendChild(firstChild);
  parentElement.appendChild(middleChild);
  parentElement.appendChild(lastChild);
  document.body.appendChild(parentElement);
  document.body.appendChild(anotherElement);

  return {
    elements: {
      singleElement,
      classElement1,
      classElement2,
      parentElement,
      firstChild,
      middleChild,
      lastChild
    }
  };
}
