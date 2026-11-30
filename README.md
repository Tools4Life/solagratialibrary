# Sola Gratia Library

A free library of Reformed and Puritan books, preserved from the former grace-ebooks.com.

- `index.html` is the home page; `library.html` is the file browser.
- `assets/data.js` is the catalogue (authors and file paths). The book files themselves are hosted in a Cloudflare R2 bucket; the bucket address is the `base` value at the top of `assets/data.js`.
- `assets/portraits/` holds the author portraits.

To move the files to another host or a custom domain, change `base` in `assets/data.js`.
