/**
 * DOC缩略图生成器
 *
 * 功能说明：
 * 1. 解析.doc文件的首页文本内容
 * 2. 使用puppeteer渲染HTML文本预览图
 * 3. 生成800x1000的PNG缩略图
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
 * 生成DOC文件的缩略图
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
            // 1. 提取doc文件首页文本
            const text = await wordParser.extractFirstPage(src, 'doc');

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

            // 4. 转义HTML特殊字符
            const escapeHtml = (text) => {
                return text
                    .replace(/&/g, '&amp;')
                    .replace(/</g, '&lt;')
                    .replace(/>/g, '&gt;')
                    .replace(/"/g, '&quot;')
                    .replace(/'/g, '&#039;');
            };

            // 5. 将文本转换为段落
            const paragraphs = text.split('\n')
                .filter(line => line.trim() !== '')
                .map(line => `<p>${escapeHtml(line)}</p>`)
                .join('');

            // 6. 构建HTML内容
            const fullHtml = `
                <!DOCTYPE html>
                <html>
                <head>
                    <meta charset="UTF-8">
                    <style>
                        body {
                            margin: 20px;
                            padding: 20px;
                            font-family: Arial, sans-serif;
                            background: white;
                        }
                        .notice {
                            background: #fff3cd;
                            border: 1px solid #ffc107;
                            padding: 10px;
                            margin-bottom: 15px;
                            color: #856404;
                            font-size: 14px;
                        }
                        p {
                            margin: 0 0 10px 0;
                            line-height: 1.6;
                            color: #333;
                        }
                    </style>
                </head>
                <body>
                    <div class="notice">此文件为旧版Word格式(.doc)，仅显示文本内容</div>
                    ${paragraphs}
                </body>
                </html>
            `;

            await page.setContent(fullHtml);

            // 7. 等待渲染完成
            await page.waitForTimeout(300);

            // 8. 截图保存
            await page.screenshot({
                path: dest,
                type: 'png',
                clip: { x: 0, y: 0, width: 800, height: 1000 }
            });

            // 9. 关闭浏览器
            await browser.close();
            browser = null;

            // 10. 获取图片尺寸
            const size = await imageSize(dest);

            // 11. 验证生成结果
            if (!fs.existsSync(dest) || size.width === 0) {
                return reject(new Error('doc缩略图生成失败'));
            }

            // 12. 更新item元数据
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

            return reject(new Error(`DOC缩略图生成失败: ${err.message}`));
        }
    });
};
