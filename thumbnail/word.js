/**
 * Word文档缩略图生成器（统一入口）
 *
 * 功能说明：
 * 1. 自动识别.doc和.docx文件格式
 * 2. 解析Word文件的首页内容
 * 3. 使用puppeteer将内容渲染为PNG图片
 * 4. 生成800x1000的缩略图
 *
 * 依赖：
 * - word-parser: Word文件解析
 * - puppeteer-core: 无头浏览器渲染
 * - image-size: 获取图片尺寸
 */

const fs = require('fs');
const path = require('path');
const wordParser = require('./../js/word-parser.js');
const puppeteer = require('puppeteer-core');
const imageSize = require('./../js/image-size.js');

/**
 * 检测文件格式
 * @param {string} filePath - 文件路径
 * @returns {string} 返回'doc'或'docx'
 */
function detectFileFormat(filePath) {
    const ext = path.extname(filePath).toLowerCase();
    if (ext === '.docx') {
        return 'docx';
    } else if (ext === '.doc') {
        return 'doc';
    } else {
        throw new Error(`不支持的文件格式: ${ext}`);
    }
}

/**
 * 转义HTML特殊字符
 * @param {string} text - 需要转义的文本
 * @returns {string} 转义后的文本
 */
function escapeHtml(text) {
    return text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

/**
 * 为DOCX格式构建HTML内容
 * @param {string} html - 解析后的HTML内容
 * @returns {string} 完整的HTML页面
 */
function buildDocxHtml(html) {
    return `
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
}

/**
 * 为DOC格式构建HTML内容
 * @param {string} text - 提取的纯文本内容
 * @returns {string} 完整的HTML页面
 */
function buildDocHtml(text) {
    // 将文本转换为段落
    const paragraphs = text.split('\n')
        .filter(line => line.trim() !== '')
        .map(line => `<p>${escapeHtml(line)}</p>`)
        .join('');

    return `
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
}

/**
 * 生成Word文档缩略图（统一入口）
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
            // 1. 检测文件格式
            const format = detectFileFormat(src);

            // 2. 解析文件内容
            let htmlContent;
            if (format === 'docx') {
                const html = await wordParser.extractFirstPage(src, 'docx');
                htmlContent = buildDocxHtml(html);
            } else {
                const text = await wordParser.extractFirstPage(src, 'doc');
                htmlContent = buildDocHtml(text);
            }

            // 3. 启动puppeteer浏览器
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

            // 4. 创建新页面并设置视口
            const page = await browser.newPage();
            await page.setViewport({ width: 800, height: 1000 });

            // 5. 加载HTML内容
            await page.setContent(htmlContent);

            // 6. 等待渲染完成
            const waitTime = format === 'docx' ? 500 : 300;
            await page.waitForTimeout(waitTime);

            // 7. 截图保存
            await page.screenshot({
                path: dest,
                type: 'png',
                clip: { x: 0, y: 0, width: 800, height: 1000 }
            });

            // 8. 关闭浏览器
            await browser.close();
            browser = null;

            // 9. 获取生成图片的尺寸
            const size = await imageSize(dest);

            // 10. 验证生成结果
            if (!fs.existsSync(dest) || size.width === 0) {
                return reject(new Error(`${format}缩略图生成失败`));
            }

            // 11. 更新item元数据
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

            return reject(new Error(`Word缩略图生成失败: ${err.message}`));
        }
    });
};
