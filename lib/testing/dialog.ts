// jsdom has the `<dialog>` element without the methods that open and close
// it. These stand in for them in a component test: they keep the `open`
// attribute and fire `close`, which is all a component reads of a dialog.

// Methods, so each is a function with a `this` of its own.
const methods = {
  close(this: HTMLDialogElement) {
    if (this.hasAttribute("open")) {
      this.removeAttribute("open");
      this.dispatchEvent(new Event("close"));
    }
  },
  showModal(this: HTMLDialogElement) {
    this.setAttribute("open", "");
  },
};

/** Gives every `<dialog>` of the test's document `showModal` and `close`. */
export const installDialogMethods = () => {
  Object.assign(HTMLDialogElement.prototype, methods);
};
