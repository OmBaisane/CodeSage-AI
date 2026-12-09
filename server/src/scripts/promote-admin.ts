import 'dotenv/config';
import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import * as argon2 from 'argon2';
import { PrismaService } from '../prisma/prisma.service.js';
import { emailSchema } from '../auth/auth.schemas.js';

async function promptHidden(message: string): Promise<string> {
  if (!stdin.isTTY || typeof stdin.setRawMode !== 'function') {
    throw new Error('Hidden password input requires an interactive terminal.');
  }

  stdout.write(message);

  return new Promise((resolve, reject) => {
    let password = '';

    const cleanup = () => {
      stdin.off('data', handleInput);
      stdin.setRawMode(false);
      stdin.pause();
      stdout.write('\n');
    };

    const handleInput = (chunk: Buffer | string) => {
      for (const character of chunk.toString()) {
        if (character === '\u0003') {
          cleanup();
          reject(new Error('Operation cancelled.'));
          return;
        }

        if (character === '\r' || character === '\n') {
          cleanup();
          resolve(password);
          return;
        }

        if (character === '\u007f' || character === '\b') {
          password = Array.from(password).slice(0, -1).join('');
          continue;
        }

        if (character >= ' ') {
          password += character;
        }
      }
    };

    stdin.setRawMode(true);
    stdin.resume();
    stdin.on('data', handleInput);
  });
}

async function main(): Promise<void> {
  const prisma = new PrismaService();

  try {
    await prisma.$connect();

    const terminal = createInterface({
      input: stdin,
      output: stdout,
    });

    const rawEmail = await terminal.question('Existing account email: ');
    terminal.close();

    const emailResult = emailSchema.safeParse(rawEmail);

    if (!emailResult.success) {
      throw new Error('Please enter a valid email address.');
    }

    const user = await prisma.user.findUnique({
      where: { email: emailResult.data },
      select: {
        id: true,
        email: true,
        passwordHash: true,
        role: true,
        status: true,
      },
    });

    if (!user) {
      throw new Error(
        'No account found with this email. Register normally first.',
      );
    }

    if (user.role === 'ADMIN') {
      stdout.write('This account is already an ADMIN.\n');
      return;
    }

    if (user.status !== 'ACTIVE') {
      throw new Error('Suspended accounts cannot be promoted.');
    }

    let password = await promptHidden('Current account password: ');

    if (!password) {
      throw new Error('Password cannot be empty.');
    }

    const passwordValid = await argon2.verify(user.passwordHash, password);

    password = '';

    if (!passwordValid) {
      throw new Error('Password verification failed.');
    }

    const confirmation = createInterface({
      input: stdin,
      output: stdout,
    });

    const answer = await confirmation.question(
      `Promote ${user.email} to ADMIN? (y/N): `,
    );

    confirmation.close();

    if (answer.trim().toLowerCase() !== 'y') {
      stdout.write('Admin promotion cancelled.\n');
      return;
    }

    const result = await prisma.user.updateMany({
      where: {
        id: user.id,
        passwordHash: user.passwordHash,
        role: 'USER',
        status: 'ACTIVE',
      },
      data: {
        role: 'ADMIN',
      },
    });

    if (result.count !== 1) {
      throw new Error(
        'Account changed during promotion. Please retry after verifying its current state.',
      );
    }

    stdout.write(`Successfully promoted ${user.email} to ADMIN.\n`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  const message =
    error instanceof Error ? error.message : 'Unexpected bootstrap error.';

  console.error(`Admin promotion failed: ${message}`);
  process.exitCode = 1;
});
