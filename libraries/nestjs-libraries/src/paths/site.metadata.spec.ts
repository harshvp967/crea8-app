import { appPageMetadata } from '@gitroom/frontend/components/layout/site.metadata';

describe('app tab titles', () => {
  const saved = process.env.SITE_STEALTH;
  afterEach(() => {
    if (saved === undefined) {
      delete process.env.SITE_STEALTH;
    } else {
      process.env.SITE_STEALTH = saved;
    }
  });

  it('names the page in stealth mode and stays out of search', () => {
    delete process.env.SITE_STEALTH;
    const meta = appPageMetadata();
    expect(meta.title).toEqual({ default: 'crea8.one', template: '%s · crea8.one' });
    expect(meta.robots).toEqual({ index: false, follow: false });
    expect(meta.description).toBeUndefined();
    expect(meta.openGraph).toBeUndefined();
  });

  it('uses the same template with stealth off', () => {
    process.env.SITE_STEALTH = 'false';
    expect(appPageMetadata().title).toEqual({ default: 'crea8.one', template: '%s · crea8.one' });
  });
});
