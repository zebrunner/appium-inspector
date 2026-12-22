import {render} from 'dom-serializer';
import {findAll, removeElement} from 'domutils';
import {parseDocument} from 'htmlparser2';

const RECT_ATTRS = ['width', 'height', 'x', 'y'];

/**
 * JS code that is executed in the webview to set the needed attributes on the DOM so the source can be used for the
 * native inspector window.
 *
 * NOTE:
 * object destructuring the arguments resulted in this error with iOS (not with Android)
 *
 * `Duplicate parameter 'e' not allowed in function with destructuring parameters.`
 *
 * That's why the object destructuring is done in the method itself
 */
export function setHtmlElementAttributes(obj: {
  isAndroid: boolean;
  webviewTopOffset: number;
  webviewLeftOffset: number;
}): void {
  const {isAndroid, webviewTopOffset, webviewLeftOffset} = obj;
  const htmlElements = document.body.getElementsByTagName('*');
  // iOS uses CSS sizes for elements and screenshots, Android sizes times DPR
  // for other platforms, use default DPR of 1
  const dpr = isAndroid ? window.devicePixelRatio : 1;

  Array.from(htmlElements).forEach((el) => {
    const rect = el.getBoundingClientRect();

    el.setAttribute('data-appium-inspector-width', String(Math.round(rect.width * dpr)));
    el.setAttribute('data-appium-inspector-height', String(Math.round(rect.height * dpr)));
    el.setAttribute(
      'data-appium-inspector-x',
      String(Math.round(webviewLeftOffset + (rect.left - window.scrollX) * dpr)),
    );
    el.setAttribute(
      'data-appium-inspector-y',
      String(Math.round(webviewTopOffset + (rect.top - window.scrollY) * dpr)),
    );
  });
}

/**
 * Parse the source if it's HTML:
 * - head and scripts need to be removed to clean the HTML tree
 * - all custom attributes need to be transformed to normal width/height/x/y
 */
export function parseHtmlSource(source: string): string {
  // TODO this check is a bit brittle, figure out a better way to check whether we have a web
  // source vs something else. Just checking for <html in the source doesn't work because fake
  // driver app sources can include embedded <html elements even though the overall source is not
  // html. So for now just look for fake-drivery things like <app> or <mock...> and ensure we don't
  // parse that as html
  if (!source.includes('<html') || source.includes('<app ') || source.includes('<mock')) {
    return source;
  }

  const dom = parseDocument(source);

  // Remove the head and the scripts
  findAll((el) => el.name === 'head', dom).forEach(removeElement);
  findAll((el) => el.name === 'script', dom).forEach(removeElement);

  // Clean the source
  for (const el of findAll(() => true, dom)) {
    // remove all existing width height or x/y attributes
    for (const rectAttr of RECT_ATTRS) {
      delete el.attribs[rectAttr];
    }
    // remove all `data-appium-inspector-` prefixes so only the width|height|x|y are there
    for (const rectAttr of RECT_ATTRS) {
      const value = el.attribs[`data-appium-inspector-${rectAttr}`];
      if (value) {
        el.attribs[rectAttr] = value;
        delete el.attribs[`data-appium-inspector-${rectAttr}`];
      }
    }
  }

  return render(dom, {xmlMode: true});
}
