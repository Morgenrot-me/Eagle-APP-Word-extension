/**
 * DOCX缩略图生成器
 *
 * 功能说明：
 * 1. 解析.docx文件的首页内容
 * 2. 使用puppeteer将HTML渲染为PNG图片
 * 3. 生成400x400左右的缩略图
 *
 * 依赖：
 * - word-parser: Word文件解析
 * - puppeteer-core: 无头浏览器渲染
 * - image-size: 获取图片尺寸
 */

const fs = require('fs');
const wordParser = require('./../js/word-parser.js');
const puppeteer = require('puppeteer-core');
const imageSize = require('./../js/image-size.js');

/**
 * 生成DOCX文件的缩略图
 * @param {Object} params - 参数对象
 * @param {string} params.src - 源文件路径
 * @param {string} params.dest - 目标缩略图路径
 * @param {Object} params.item - 文件元数据对象
 * @returns {Promise<Object>} 返回更新后的item对象
 */
module.exports = async ({ src, dest, item }) => {
    return new Promise(async (resolve, reject) => {
        let browser = null;

        try {
            // 1. 解析docx文件首页内容
            const html = await wordParser.extractFirstPage(src, 'docx');

            // 2. 启动puppeteer浏览器
            const chromePath = process.env.CHROME_PATH ||
                              process.env.CHROMIUM_PATH ||
                              'chrome';

            browser = await puppeteer.launch({
                headless: true,
                executablePath: chromePath,
                args: [
                    '--no-sandbox',
                    '--disable-setuid-sandbox',
                    '--disable-dev-shm-usage'
                ]
            });

            // 3. 创建新页面并设置视口
            const page = await browser.newPage();
            await page.setViewport({ width: 800, height: 1000 });

            // 4. 加载HTML内容
            const fullHtml = `
                <!DOCTYPE html>
                <html>
                <head>
                    <meta charset="UTF-8">
                    <style>
                        body {
                            margin: 20px;
                            padding: 20px;
                            font-family: 'Calibri', 'Arial', sans-serif;
                            font-size: 11pt;
                            background: white;
                        }
                        p { margin: 0 0 8pt 0; line-height: 1.15; }
                        h1 { font-size: 24px; margin: 20px 0 10px 0; }
                        h2 { font-size: 20px; margin: 18px 0 8px 0; }
                        h3 { font-size: 16px; margin: 16px 0 6px 0; }
                        img { max-width: 100%; height: auto; }
                        table { border-collapse: collapse; width: 100%; margin: 10px 0; }
                        td, th { border: 1px solid #ddd; padding: 6px; }
                    </style>
                </head>
                <body>${html}</body>
                </html>
            `;

            await page.setContent(fullHtml);

            // 5. 等待图片加载
            await page.waitForTimeout(500);

            // 6. 截图保存
            await page.screenshot({
                path: dest,
                type: 'png',
                clip: { x: 0, y: 0, width: 800, height: 1000 }
            });

            // 7. 关闭浏览器
            await browser.close();
            browser = null;

            // 8. 获取生成图片的尺寸
            const size = await imageSize(dest);

            // 9. 验证生成结果
            if (!fs.existsSync(dest) || size.width === 0) {
                return reject(new Error('docx缩略图生成失败'));
            }

            // 10. 更新item元数据
            item.height = size?.height || item.height;
            item.width = size?.width || item.width;

            return resolve(item);

        } catch (err) {
            // 清理资源
            if (browser) {
                try {
                    await browser.close();
                } catch (e) {
                    // 忽略关闭错误
                }
            }

            return reject(new Error(`DOCX缩略图生成失败: ${err.message}`));
        }
    });
};
