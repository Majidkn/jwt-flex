import { Controller, Get, Module, Req, UseGuards } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { JwtAuthGuard, UseJwtAuth } from 'jwt-flex/nest';
import 'reflect-metadata';
import { checkEs256, checkProtected, checkRs256, ec, rsa, secret } from './check.js';

@Controller('guard')
@UseGuards(new JwtAuthGuard({ secret }))
class GuardController {
  @Get()
  get(@Req() req: any) {
    return { user: req.user };
  }
}

@Controller('class')
@UseJwtAuth({ secret })
class ClassController {
  @Get()
  get(@Req() req: any) {
    return { user: req.user };
  }
}

@Controller('method')
class MethodController {
  @Get('above')
  @UseJwtAuth({ secret })
  above(@Req() req: any) {
    return { user: req.user };
  }

  @UseJwtAuth({ secret })
  @Get('below')
  below(@Req() req: any) {
    return { user: req.user };
  }
}

@Controller('rs256')
@UseJwtAuth({ secret: rsa.publicKey, algorithm: 'RS256' })
class Rs256Controller {
  @Get()
  get(@Req() req: any) {
    return { user: req.user };
  }
}

@Controller('es256')
@UseJwtAuth({ secret: ec.publicKey, algorithm: 'ES256' })
class Es256Controller {
  @Get()
  get(@Req() req: any) {
    return { user: req.user };
  }
}

@Module({
  controllers: [
    GuardController,
    ClassController,
    MethodController,
    Rs256Controller,
    Es256Controller,
  ],
})
class AppModule {}

async function main() {
  const app = await NestFactory.create(AppModule, { logger: false });
  await app.listen(0, '127.0.0.1');
  const url = await app.getUrl();
  try {
    for (const path of ['guard', 'class', 'method/above', 'method/below']) {
      await checkProtected(`${url}/${path}`);
    }
    await checkRs256(`${url}/rs256`);
    await checkEs256(`${url}/es256`);
  } finally {
    await app.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
