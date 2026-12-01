import * as crypto from 'crypto';
import { diskStorage } from 'multer';
import * as path from 'path';
import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';

// md5 加密
export function md5(str:string):string {
    const hash = crypto.createHash('md5');
    hash.update(str);
    return hash.digest('hex');
}

// 中文路径兼容性编码
export function decodeOriginalName(originalname: string): string {
  if (/[\u0080-\u009f]/.test(originalname)) {
    const fixed = Buffer.from(originalname, 'latin1').toString('utf8');
    if (!fixed.includes('\uFFFD') && /[^\x00-\x7F]/.test(fixed)) {
      return fixed;
    }
  }
  return originalname;
}

export interface ParseIntPipeOptions {
  min?: number;
  max?: number;
}
// 生成一个支持自定义字段名的 ParseIntPipe 实例
export function generateParseIntPipe(
  fieldName: string,
  options: ParseIntPipeOptions = {},
) {
  @Injectable()
  class ParseIntPipe implements PipeTransform<string, number> {
    transform(value: string): number {
      // 严格校验：只允许纯数字（或负号+数字）
      if (!/^-?\d+$/.test(String(value))) {
        throw new BadRequestException(`${fieldName} 必须是数字`);
      }

      const val = Number(value);

      if (!Number.isSafeInteger(val)) {
        throw new BadRequestException(`${fieldName} 必须是有效整数`);
      }

      if (options.min !== undefined && val < options.min) {
        throw new BadRequestException(`${fieldName} 不能小于 ${options.min}`);
      }

      if (options.max !== undefined && val > options.max) {
        throw new BadRequestException(`${fieldName} 不能大于 ${options.max}`);
      }

      return val;
    }
  }

  return new ParseIntPipe();
}