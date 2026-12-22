import {promises as fs} from 'node:fs';
import {join} from 'node:path';

import {describe, expect, it} from 'vitest';

import {parseHtmlSource} from '../../../app/common/renderer/utils/webview.js';

describe('webview-helpers.js', function () {
  describe('#parseHtmlSource', function () {
    it('should parse html to proper xml', async function () {
      const original = await fs.readFile(join(__dirname, 'mocks', 'appium.page.original.html'), 'utf8');
      const parsed = await fs.readFile(join(__dirname, 'mocks', 'appium.page.parsed.html'), 'utf8');
      expect(parseHtmlSource(original)).toEqual(parsed);
    });

    it('should do nothing if the source is already xml', function () {
      const basicXmlSource = `<hierarchy>
        <root>
          <firstA>
            <secondA/>
            <secondB/>
          </firstA>
          <firstB>
            <secondC/>
            <secondD/>
          </firstB>
        </root>
      </hierarchy>`;
      expect(parseHtmlSource(basicXmlSource)).toEqual(basicXmlSource);
    });

    it('should remove the head and the scripts and keep only the inspector rect attributes', function () {
      const source =
        '<html><head><title>T</title><script>head()</script></head>' +
        '<body><div width="1" x="5" data-appium-inspector-width="10" data-appium-inspector-height="20" ' +
        'data-appium-inspector-x="0" data-appium-inspector-y="">a &amp; b<script>body()</script></div></body></html>';
      expect(parseHtmlSource(source)).toEqual(
        '<html><body><div data-appium-inspector-y="" width="10" height="20" x="0">a &amp; b</div></body></html>',
      );
    });

    it('should parse a deeply nested page without overflowing the stack', function () {
      const depth = 20000;
      const source = `<html><body>${'<div>'.repeat(depth)}x${'</div>'.repeat(depth)}</body></html>`;
      expect(parseHtmlSource(source)).toEqual(
        `<html><body>${'<div>'.repeat(depth)}x${'</div>'.repeat(depth)}</body></html>`,
      );
    });
  });
});
