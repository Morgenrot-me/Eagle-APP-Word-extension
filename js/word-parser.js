/**
 * Word文件解析核心库
 *
 * 功能说明：
 * 1. 解析.docx文件为HTML格式，保留富文本格式
 * 2. 解析.doc文件为纯文本
 * 3. 提取文档首页内容用于缩略图生成
 *
 * 依赖：
 * - mammoth: 用于解析.docx文件
 * - word-extractor: 用于解析.doc文件
 */

const mammoth = require('mammoth');
const WordExtractor = require('word-extractor');
const fs = require('fs');

/**
 * 将.docx文件转换为HTML
 * @param {string} filePath - docx文件路径
 * @returns {Promise<{html: string, messages: Array}>} 返回HTML内容和消息
 */
async function docx2html(filePath) {
    try {
        // 配置mammoth选项
        const options = {
            // 样式映射：将Word样式映射到HTML标签
            styleMap: [
                "p[style-name='Heading 1'] => h1:fresh",
                "p[style-name='Heading 2'] => h2:fresh",
                "p[style-name='Heading 3'] => h3:fresh",
                "p[style-name='标题 1'] => h1:fresh",
                "p[style-name='标题 2'] => h2:fresh",
                "p[style-name='标题 3'] => h3:fresh",
                "r[style-name='Strong'] => strong",
                "r[style-name='Emphasis'] => em",
                "r[style-name='加粗'] => strong",
                "r[style-name='斜体'] => em",
            ],
            // 图片转换：将图片转换为base64内联
            convertImage: mammoth.images.imgElement(function(image) {
                return image.read("base64").then(function(imageBuffer) {
                    return {
                        src: "data:" + image.contentType + ";base64," + imageBuffer
                    };
                });
            })
        };

        // 执行转换
        const result = await mammoth.convertToHtml({path: filePath}, options);

        return {
            html: result.value,
            messages: result.messages
        };
    } catch (err) {
        throw new Error(`解析docx文件失败: ${err.message}`);
    }
}

/**
 * 将.doc文件转换为纯文本
 * @param {string} filePath - doc文件路径
 * @returns {Promise<string>} 返回文本内容
 */
async function doc2text(filePath) {
    try {
        const extractor = new WordExtractor();
        const extracted = await extractor.extract(filePath);
        const text = extracted.getBody();

        return text;
    } catch (err) {
        throw new Error(`解析doc文件失败: ${err.message}`);
    }
}

/**
 * 截断HTML内容，保留前N个字符
 * @param {string} html - HTML内容
 * @param {number} maxLength - 最大长度
 * @returns {string} 截断后的HTML
 */
function truncateHtml(html, maxLength) {
    if (html.length <= maxLength) {
        return html;
    }

    // 简单截断，保留完整的标签
    let truncated = html.substring(0, maxLength);

    // 查找最后一个完整的段落标签
    const lastPTag = truncated.lastIndexOf('</p>');
    if (lastPTag > 0) {
        truncated = truncated.substring(0, lastPTag + 4);
    }

    return truncated;
}

/**
 * 提取文档首页内容
 * @param {string} filePath - 文件路径
 * @param {string} format - 文件格式 ('doc' 或 'docx')
 * @returns {Promise<string>} 返回首页内容（HTML或文本）
 */
async function extractFirstPage(filePath, format) {
    try {
        if (format === 'docx') {
            // 解析docx文件
            const { html } = await docx2html(filePath);

            // 截取前2000个字符作为首页内容
            return truncateHtml(html, 2000);
        } else if (format === 'doc') {
            // 解析doc文件
            const text = await doc2text(filePath);

            // 截取前800个字符作为首页内容
            return text.substring(0, 800);
        } else {
            throw new Error(`不支持的文件格式: ${format}`);
        }
    } catch (err) {
        throw new Error(`提取首页内容失败: ${err.message}`);
    }
}

/**
 * 检测文件格式
 * @param {string} filePath - 文件路径
 * @returns {Promise<string>} 返回文件格式 ('doc' 或 'docx')
 */
async function detectFormat(filePath) {
    const ext = filePath.toLowerCase().split('.').pop();

    if (ext === 'docx') {
        return 'docx';
    } else if (ext === 'doc') {
        return 'doc';
    } else {
        throw new Error(`不支持的文件扩展名: ${ext}`);
    }
}

// 导出模块
module.exports = {
    docx2html,
    doc2text,
    extractFirstPage,
    detectFormat
};
