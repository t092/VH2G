const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const SPRITE_SIZE = 64;
const MAZE_WIDTH = 1600;
const MAZE_HEIGHT = 1600;
const VIEWPORT_WIDTH = 800;
const VIEWPORT_HEIGHT = 600;

const ENEMY_NAME = 'PinkSkull';
const ENEMY_SIZE = 64;

const BLUE_DEVIL_NAME = 'BlueDevil';
const BLUE_DEVIL_SIZE = 64;
const BLUE_DEVIL_HP_BASE = 500;
const BLUE_DEVIL_ATTACK_BASE = 50;
const BLUE_DEVIL_SPEED = 1.5;
const BLUE_DEVIL_SHOOT_INTERVAL = 60;
const BLUE_DEVIL_LASER_SPEED = 8;
const BLUE_DEVIL_LASER_WIDTH = 40;
const BLUE_DEVIL_LASER_HEIGHT = 10;
const BLUE_DEVIL_RANGE = 6 * 64;
const BLUE_DEVIL_EXP = 100;
const BLUE_DEVIL_UNLOCK_LEVEL = 5;
const BULLET_SIZE = 12;
const BULLET_SPEED = 10;
const SHOOT_INTERVAL = 15;
const ENEMY_COUNT = 5;
const ENEMY_HP_BASE = 50;
const ENEMY_SPEED = 2;
const ENEMY_ATTACK = 5;
const EXP_PER_KILL = 5;
const EXP_PER_LEVEL = 100;
const HP_PER_LEVEL = 20;
const ENEMY_HP_PER_LEVEL = 5;
const FIREBALL_RANGE = 5 * 64;
const FIREBALL_SPEED = 6;
const FIREBALL_SIZE = 20;
const ENEMY_SHOOT_INTERVAL = 90;

const player = {
    x: (MAZE_WIDTH - SPRITE_SIZE) / 2,
    y: (MAZE_HEIGHT - SPRITE_SIZE) / 2,
    speed: 4,
    direction: 'down',
    frameIndex: 0,
    isMoving: false,
    animationFrame: 0,
    hp: 100,
    maxHp: 100,
    level: 1,
    attack: 50,
    shootCooldown: 0,
    exp: 0,
    kills: 0,
    blueDevilKills: 0,
    invincible: 0
};

let gameOver = false;

let bullets = [];
let fireballs = [];
let lasers = [];
let enemies = [];
let blueDevils = [];
let enemyHpMultiplier = 0;
let blueDevilHpMultiplier = 0;
let blueDevilAtkMultiplier = 0;

const camera = {
    x: 0,
    y: 0
};

const keys = {
    up: false,
    down: false,
    left: false,
    right: false
};

const sprite = new Image();
sprite.src = '416ms.png';

const background = new Image();
background.src = 'BKG2.jpg';

const enemySprite = new Image();
enemySprite.src = 'ps1s.png';

const blueDevilSprite = new Image();
blueDevilSprite.src = 'BlueDevil.png';

const animations = {
    down: { row: 0, frames: 4 },
    up: { row: 1, frames: 4 },
    right: { row: 2, frames: [2, 3] },
    left: { row: 2, frames: [0, 1] }
};

document.addEventListener('keydown', (e) => {
    switch(e.key) {
        case 'ArrowUp': keys.up = true; break;
        case 'ArrowDown': keys.down = true; break;
        case 'ArrowLeft': keys.left = true; break;
        case 'ArrowRight': keys.right = true; break;
        case ' ': shootBullet(); break;
    }
});

document.addEventListener('keyup', (e) => {
    switch(e.key) {
        case 'ArrowUp': keys.up = false; break;
        case 'ArrowDown': keys.down = false; break;
        case 'ArrowLeft': keys.left = false; break;
        case 'ArrowRight': keys.right = false; break;
    }
});

function shootBullet() {
    if (player.shootCooldown > 0) return;
    
    let target = null;
    let minDist = Infinity;
    for (let enemy of enemies) {
        const dx = enemy.x + ENEMY_SIZE/2 - (player.x + SPRITE_SIZE/2);
        const dy = enemy.y + ENEMY_SIZE/2 - (player.y + SPRITE_SIZE/2);
        const dist = dx * dx + dy * dy;
        if (dist < minDist) {
            minDist = dist;
            target = enemy;
        }
    }
    
    if (target && minDist < 800 * 800) {
        const dx = target.x + ENEMY_SIZE/2 - (player.x + SPRITE_SIZE/2);
        const dy = target.y + ENEMY_SIZE/2 - (player.y + SPRITE_SIZE/2);
        const angle = Math.atan2(dy, dx);
        
        let bulletX = player.x + SPRITE_SIZE / 2;
        let bulletY = player.y + SPRITE_SIZE / 2;
        
        if (player.direction === 'down') {
            bulletX = player.x + SPRITE_SIZE / 2;
            bulletY = player.y + SPRITE_SIZE;
        } else if (player.direction === 'up') {
            bulletX = player.x + SPRITE_SIZE / 2;
            bulletY = player.y;
        } else if (player.direction === 'left') {
            bulletX = player.x;
            bulletY = player.y + SPRITE_SIZE / 2;
        } else if (player.direction === 'right') {
            bulletX = player.x + SPRITE_SIZE;
            bulletY = player.y + SPRITE_SIZE / 2;
        }
        
        bullets.push({
            x: bulletX,
            y: bulletY,
            vx: Math.cos(angle) * BULLET_SPEED,
            vy: Math.sin(angle) * BULLET_SPEED,
            life: 60
        });
        player.shootCooldown = SHOOT_INTERVAL;
    }
}

function getValidEnemyPosition() {
    let attempts = 0;
    while (attempts < 100) {
        const x = Math.random() * (MAZE_WIDTH - ENEMY_SIZE);
        const y = Math.random() * (MAZE_HEIGHT - ENEMY_SIZE);
        
        const dx = (x + ENEMY_SIZE/2) - (player.x + SPRITE_SIZE/2);
        const dy = (y + ENEMY_SIZE/2) - (player.y + SPRITE_SIZE/2);
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        if (dist > 250) {
            return { x, y };
        }
        attempts++;
    }
    const angle = Math.random() * Math.PI * 2;
    return {
        x: player.x + Math.cos(angle) * 350,
        y: player.y + Math.sin(angle) * 350
    };
}

function getValidBlueDevilPosition() {
    let attempts = 0;
    while (attempts < 100) {
        const x = Math.random() * (MAZE_WIDTH - BLUE_DEVIL_SIZE);
        const y = Math.random() * (MAZE_HEIGHT - BLUE_DEVIL_SIZE);
        
        const dx = (x + BLUE_DEVIL_SIZE/2) - (player.x + SPRITE_SIZE/2);
        const dy = (y + BLUE_DEVIL_SIZE/2) - (player.y + SPRITE_SIZE/2);
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        if (dist > 300) {
            return { x, y };
        }
        attempts++;
    }
    const angle = Math.random() * Math.PI * 2;
    return {
        x: player.x + Math.cos(angle) * 400,
        y: player.y + Math.sin(angle) * 400
    };
}

function initEnemies() {
    enemies = [];
    for (let i = 0; i < ENEMY_COUNT; i++) {
        const pos = getValidEnemyPosition();
        enemies.push({
            x: Math.max(0, Math.min(pos.x, MAZE_WIDTH - ENEMY_SIZE)),
            y: Math.max(0, Math.min(pos.y, MAZE_HEIGHT - ENEMY_SIZE)),
            hp: ENEMY_HP_BASE + enemyHpMultiplier,
            maxHp: ENEMY_HP_BASE + enemyHpMultiplier,
            animationFrame: 0,
            direction: 'down',
            shootCooldown: Math.random() * ENEMY_SHOOT_INTERVAL
        });
    }
}

function trySpawnBlueDevil() {
    if (player.level >= BLUE_DEVIL_UNLOCK_LEVEL && blueDevils.length < 1) {
        const pos = getValidBlueDevilPosition();
        blueDevils.push({
            x: Math.max(0, Math.min(pos.x, MAZE_WIDTH - BLUE_DEVIL_SIZE)),
            y: Math.max(0, Math.min(pos.y, MAZE_HEIGHT - BLUE_DEVIL_SIZE)),
            hp: BLUE_DEVIL_HP_BASE + blueDevilHpMultiplier,
            maxHp: BLUE_DEVIL_HP_BASE + blueDevilHpMultiplier,
            attack: BLUE_DEVIL_ATTACK_BASE + blueDevilAtkMultiplier,
            animationFrame: 0,
            direction: 'down',
            shootCooldown: Math.random() * BLUE_DEVIL_SHOOT_INTERVAL
        });
    }
}

function respawnEnemy(index) {
    enemies.splice(index, 1);
    player.kills++;
    player.exp += EXP_PER_KILL;
    
    if (player.exp >= EXP_PER_LEVEL) {
        player.level++;
        player.exp -= EXP_PER_LEVEL;
        player.maxHp += HP_PER_LEVEL;
        player.hp = player.maxHp;
        enemyHpMultiplier += ENEMY_HP_PER_LEVEL;
        blueDevilHpMultiplier += 10;
        blueDevilAtkMultiplier += 10;
        trySpawnBlueDevil();
    }
    
    if (enemies.length < ENEMY_COUNT) {
        const pos = getValidEnemyPosition();
        enemies.push({
            x: Math.max(0, Math.min(pos.x, MAZE_WIDTH - ENEMY_SIZE)),
            y: Math.max(0, Math.min(pos.y, MAZE_HEIGHT - ENEMY_SIZE)),
            hp: ENEMY_HP_BASE + enemyHpMultiplier,
            maxHp: ENEMY_HP_BASE + enemyHpMultiplier,
            animationFrame: 0,
            direction: 'down',
            shootCooldown: ENEMY_SHOOT_INTERVAL
        });
    }
}

function respawnBlueDevil(index) {
    blueDevils.splice(index, 1);
    player.exp += BLUE_DEVIL_EXP;
    player.blueDevilKills++;
    
    if (player.exp >= EXP_PER_LEVEL) {
        player.level++;
        player.exp -= EXP_PER_LEVEL;
        player.maxHp += HP_PER_LEVEL;
        player.hp = player.maxHp;
        enemyHpMultiplier += ENEMY_HP_PER_LEVEL;
        blueDevilHpMultiplier += 10;
        blueDevilAtkMultiplier += 10;
    }
    
    const pos = getValidBlueDevilPosition();
    blueDevils.push({
        x: Math.max(0, Math.min(pos.x, MAZE_WIDTH - BLUE_DEVIL_SIZE)),
        y: Math.max(0, Math.min(pos.y, MAZE_HEIGHT - BLUE_DEVIL_SIZE)),
        hp: BLUE_DEVIL_HP_BASE + blueDevilHpMultiplier,
        maxHp: BLUE_DEVIL_HP_BASE + blueDevilHpMultiplier,
        attack: BLUE_DEVIL_ATTACK_BASE + blueDevilAtkMultiplier,
        animationFrame: 0,
        direction: 'down',
        shootCooldown: BLUE_DEVIL_SHOOT_INTERVAL
    });
}

function checkCollision(x1, y1, w1, h1, x2, y2, w2, h2) {
    return x1 < x2 + w2 && x1 + w1 > x2 && y1 < y2 + h2 && y1 + h1 > y2;
}

function updateEnemies() {
    const playerCenterX = player.x + SPRITE_SIZE / 2;
    const playerCenterY = player.y + SPRITE_SIZE / 2;
    
    for (let i = 0; i < enemies.length; i++) {
        const enemy = enemies[i];
        const enemyCenterX = enemy.x + ENEMY_SIZE / 2;
        const enemyCenterY = enemy.y + ENEMY_SIZE / 2;
        
        const dx = playerCenterX - enemyCenterX;
        const dy = playerCenterY - enemyCenterY;
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        const oldX = enemy.x;
        const oldY = enemy.y;
        
        if (dist > FIREBALL_RANGE) {
            if (dist > 0) {
                enemy.x += (dx / dist) * ENEMY_SPEED;
                enemy.y += (dy / dist) * ENEMY_SPEED;
            }
        }
        
        enemy.x = Math.max(0, Math.min(enemy.x, MAZE_WIDTH - ENEMY_SIZE));
        enemy.y = Math.max(0, Math.min(enemy.y, MAZE_HEIGHT - ENEMY_SIZE));
        
        const playerRect = { x: player.x + 5, y: player.y + 5, w: SPRITE_SIZE - 10, h: SPRITE_SIZE - 10 };
        const enemyRect = { x: enemy.x + 5, y: enemy.y + 5, w: ENEMY_SIZE - 10, h: ENEMY_SIZE - 10 };
        
        if (checkCollision(playerRect.x, playerRect.y, playerRect.w, playerRect.h, 
                          enemyRect.x, enemyRect.y, enemyRect.w, enemyRect.h)) {
            enemy.x = oldX;
            enemy.y = oldY;
        }
        
        if (Math.abs(dx) > Math.abs(dy)) {
            enemy.direction = dx > 0 ? 'right' : 'left';
        } else {
            enemy.direction = dy > 0 ? 'down' : 'up';
        }
        
        enemy.animationFrame++;
        
        enemy.shootCooldown--;
        if (enemy.shootCooldown <= 0 && dist <= FIREBALL_RANGE && dist > 50) {
            const fireAngle = Math.atan2(playerCenterY - enemyCenterY, playerCenterX - enemyCenterX);
            fireballs.push({
                x: enemyCenterX,
                y: enemyCenterY,
                vx: Math.cos(fireAngle) * FIREBALL_SPEED,
                vy: Math.sin(fireAngle) * FIREBALL_SPEED,
                life: 120
            });
            enemy.shootCooldown = ENEMY_SHOOT_INTERVAL;
        }
    }
    
    for (let i = 0; i < blueDevils.length; i++) {
        const bd = blueDevils[i];
        const bdCenterX = bd.x + BLUE_DEVIL_SIZE / 2;
        const bdCenterY = bd.y + BLUE_DEVIL_SIZE / 2;
        
        const dx = playerCenterX - bdCenterX;
        const dy = playerCenterY - bdCenterY;
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        const oldX = bd.x;
        const oldY = bd.y;
        
        if (dist > BLUE_DEVIL_RANGE) {
            if (dist > 0) {
                bd.x += (dx / dist) * BLUE_DEVIL_SPEED;
                bd.y += (dy / dist) * BLUE_DEVIL_SPEED;
            }
        }
        
        bd.x = Math.max(0, Math.min(bd.x, MAZE_WIDTH - BLUE_DEVIL_SIZE));
        bd.y = Math.max(0, Math.min(bd.y, MAZE_HEIGHT - BLUE_DEVIL_SIZE));
        
        const playerRect = { x: player.x + 5, y: player.y + 5, w: SPRITE_SIZE - 10, h: SPRITE_SIZE - 10 };
        const bdRect = { x: bd.x + 5, y: bd.y + 5, w: BLUE_DEVIL_SIZE - 10, h: BLUE_DEVIL_SIZE - 10 };
        
        if (checkCollision(playerRect.x, playerRect.y, playerRect.w, playerRect.h, 
                          bdRect.x, bdRect.y, bdRect.w, bdRect.h)) {
            bd.x = oldX;
            bd.y = oldY;
        }
        
        if (Math.abs(dx) > Math.abs(dy)) {
            bd.direction = dx > 0 ? 'right' : 'left';
        } else {
            bd.direction = dy > 0 ? 'down' : 'up';
        }
        
        bd.animationFrame++;
        
        bd.shootCooldown--;
        if (bd.shootCooldown <= 0 && dist <= BLUE_DEVIL_RANGE && dist > 50) {
            let laserAngle, laserVx, laserVy;
            let laserX = bdCenterX;
            let laserY = bdCenterY;
            
            if (bd.direction === 'right') {
                laserVx = BLUE_DEVIL_LASER_SPEED;
                laserVy = 0;
                laserX = bd.x + BLUE_DEVIL_SIZE;
                laserY = bd.y + BLUE_DEVIL_SIZE / 2;
            } else if (bd.direction === 'left') {
                laserVx = -BLUE_DEVIL_LASER_SPEED;
                laserVy = 0;
                laserX = bd.x;
                laserY = bd.y + BLUE_DEVIL_SIZE / 2;
            } else if (bd.direction === 'up') {
                laserVx = 0;
                laserVy = -BLUE_DEVIL_LASER_SPEED;
                laserX = bd.x + BLUE_DEVIL_SIZE / 2;
                laserY = bd.y;
            } else {
                laserVx = 0;
                laserVy = BLUE_DEVIL_LASER_SPEED;
                laserX = bd.x + BLUE_DEVIL_SIZE / 2;
                laserY = bd.y + BLUE_DEVIL_SIZE;
            }
            
            lasers.push({
                x: laserX,
                y: laserY,
                vx: laserVx,
                vy: laserVy,
                damage: bd.attack,
                life: 150,
                direction: bd.direction
            });
            bd.shootCooldown = BLUE_DEVIL_SHOOT_INTERVAL;
        }
    }
}

function resetGame() {
    player.x = (MAZE_WIDTH - SPRITE_SIZE) / 2;
    player.y = (MAZE_HEIGHT - SPRITE_SIZE) / 2;
    player.hp = 100;
    player.maxHp = 100;
    player.level = 1;
    player.exp = 0;
    player.kills = 0;
    player.invincible = 0;
    player.shootCooldown = 0;
    player.direction = 'down';
    bullets = [];
    fireballs = [];
    lasers = [];
    enemies = [];
    blueDevils = [];
    enemyHpMultiplier = 0;
    blueDevilHpMultiplier = 0;
    blueDevilAtkMultiplier = 0;
    gameOver = false;
    initEnemies();
}

function update() {
    if (gameOver) return;
    
    player.isMoving = false;
    
    if (keys.up) {
        player.y = Math.max(0, player.y - player.speed);
        player.direction = 'up';
        player.isMoving = true;
    }
    if (keys.down) {
        player.y = Math.min(MAZE_HEIGHT - SPRITE_SIZE, player.y + player.speed);
        player.direction = 'down';
        player.isMoving = true;
    }
    if (keys.left) {
        player.x = Math.max(0, player.x - player.speed);
        player.direction = 'left';
        player.isMoving = true;
    }
    if (keys.right) {
        player.x = Math.min(MAZE_WIDTH - SPRITE_SIZE, player.x + player.speed);
        player.direction = 'right';
        player.isMoving = true;
    }
    
    if (player.isMoving) {
        player.animationFrame++;
        const anim = animations[player.direction];
        const frameCount = Array.isArray(anim.frames) ? anim.frames.length : anim.frames;
        player.frameIndex = (player.animationFrame / 8) % frameCount | 0;
    } else {
        player.frameIndex = 0;
    }
    
    if (player.shootCooldown > 0) {
        player.shootCooldown--;
    }
    
    if (player.invincible > 0) {
        player.invincible--;
    }
    
    for (let i = bullets.length - 1; i >= 0; i--) {
        bullets[i].life--;
        bullets[i].x += bullets[i].vx;
        bullets[i].y += bullets[i].vy;
        
        if (bullets[i].life <= 0 ||
            bullets[i].x < 0 || bullets[i].x > MAZE_WIDTH || 
            bullets[i].y < 0 || bullets[i].y > MAZE_HEIGHT) {
            bullets.splice(i, 1);
            continue;
        }
        
        for (let j = enemies.length - 1; j >= 0; j--) {
            const enemy = enemies[j];
            const bullet = bullets[i];
            if (bullet &&
                bullet.x > enemy.x + 10 && bullet.x < enemy.x + ENEMY_SIZE - 10 &&
                bullet.y > enemy.y + 10 && bullet.y < enemy.y + ENEMY_SIZE - 10) {
                enemy.hp -= player.attack;
                bullets.splice(i, 1);
                if (enemy.hp <= 0) {
                    respawnEnemy(j);
                }
                break;
            }
        }
        
        if (bullets[i]) {
            for (let j = blueDevils.length - 1; j >= 0; j--) {
                const bd = blueDevils[j];
                const bullet = bullets[i];
                if (bullet &&
                    bullet.x > bd.x + 10 && bullet.x < bd.x + BLUE_DEVIL_SIZE - 10 &&
                    bullet.y > bd.y + 10 && bullet.y < bd.y + BLUE_DEVIL_SIZE - 10) {
                    bd.hp -= player.attack;
                    bullets.splice(i, 1);
                    if (bd.hp <= 0) {
                        respawnBlueDevil(j);
                    }
                    break;
                }
            }
        }
    }
    
    for (let i = fireballs.length - 1; i >= 0; i--) {
        fireballs[i].life--;
        fireballs[i].x += fireballs[i].vx;
        fireballs[i].y += fireballs[i].vy;
        
        if (fireballs[i].life <= 0 ||
            fireballs[i].x < 0 || fireballs[i].x > MAZE_WIDTH || 
            fireballs[i].y < 0 || fireballs[i].y > MAZE_HEIGHT) {
            fireballs.splice(i, 1);
            continue;
        }
        
        const fb = fireballs[i];
        const playerRect = { x: player.x + 10, y: player.y + 10, w: SPRITE_SIZE - 20, h: SPRITE_SIZE - 20 };
        
        if (fb.x > playerRect.x && fb.x < playerRect.x + playerRect.w &&
            fb.y > playerRect.y && fb.y < playerRect.y + playerRect.h) {
            if (player.invincible <= 0) {
                player.hp -= ENEMY_ATTACK;
                player.invincible = 20;
                
                if (player.hp <= 0) {
                    gameOver = true;
                }
            }
            fireballs.splice(i, 1);
        }
    }
    
    for (let i = lasers.length - 1; i >= 0; i--) {
        lasers[i].life--;
        lasers[i].x += lasers[i].vx;
        lasers[i].y += lasers[i].vy;
        
        if (lasers[i].life <= 0 ||
            lasers[i].x < 0 || lasers[i].x > MAZE_WIDTH || 
            lasers[i].y < 0 || lasers[i].y > MAZE_HEIGHT) {
            lasers.splice(i, 1);
            continue;
        }
        
        const laser = lasers[i];
        const playerRect = { x: player.x + 10, y: player.y + 10, w: SPRITE_SIZE - 20, h: SPRITE_SIZE - 20 };
        
        let laserRect;
        if (laser.direction === 'left' || laser.direction === 'right') {
            laserRect = { 
                x: laser.x - BLUE_DEVIL_LASER_WIDTH / 2, 
                y: laser.y - BLUE_DEVIL_LASER_HEIGHT / 2, 
                w: BLUE_DEVIL_LASER_WIDTH, 
                h: BLUE_DEVIL_LASER_HEIGHT 
            };
        } else {
            laserRect = { 
                x: laser.x - BLUE_DEVIL_LASER_HEIGHT / 2, 
                y: laser.y - BLUE_DEVIL_LASER_WIDTH / 2, 
                w: BLUE_DEVIL_LASER_HEIGHT, 
                h: BLUE_DEVIL_LASER_WIDTH 
            };
        }
        
        if (playerRect.x < laserRect.x + laserRect.w &&
            playerRect.x + playerRect.w > laserRect.x &&
            playerRect.y < laserRect.y + laserRect.h &&
            playerRect.y + playerRect.h > laserRect.y) {
            if (player.invincible <= 0) {
                player.hp -= laser.damage;
                player.invincible = 30;
                
                if (player.hp <= 0) {
                    gameOver = true;
                }
            }
            lasers.splice(i, 1);
        }
    }
    
    updateEnemies();
    
    camera.x = player.x + SPRITE_SIZE / 2 - VIEWPORT_WIDTH / 2;
    camera.y = player.y + SPRITE_SIZE / 2 - VIEWPORT_HEIGHT / 2;
    
    camera.x = Math.max(0, Math.min(camera.x, MAZE_WIDTH - VIEWPORT_WIDTH));
    camera.y = Math.max(0, Math.min(camera.y, MAZE_HEIGHT - VIEWPORT_HEIGHT));
}

function draw() {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    if (gameOver) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        ctx.fillStyle = '#ff0000';
        ctx.font = 'bold 48px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('遊戲結束', canvas.width / 2, canvas.height / 2 - 60);
        
        ctx.fillStyle = '#fff';
        ctx.font = '24px Arial';
        ctx.fillText(`擊倒敵人: ${player.kills}`, canvas.width / 2, canvas.height / 2);
        ctx.fillText(`等級: ${player.level}`, canvas.width / 2, canvas.height / 2 + 35);
        
        ctx.fillStyle = '#4CAF50';
        ctx.fillRect(canvas.width / 2 - 80, canvas.height / 2 + 70, 160, 50);
        
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 20px Arial';
        ctx.fillText('重新開始', canvas.width / 2, canvas.height / 2 + 102);
        
        ctx.fillStyle = '#888';
        ctx.font = '16px Arial';
        ctx.fillText('點擊綠色按鈕重新開始遊戲', canvas.width / 2, canvas.height / 2 + 150);
        return;
    }
    
    ctx.save();
    ctx.translate(-camera.x, -camera.y);
    
    const tileWidth = background.width || 100;
    const tileHeight = background.height || 100;
    const startX = Math.floor(camera.x / tileWidth) * tileWidth;
    const startY = Math.floor(camera.y / tileHeight) * tileHeight;
    
    for (let by = startY - tileHeight; by < camera.y + VIEWPORT_HEIGHT + tileHeight; by += tileHeight) {
        for (let bx = startX - tileWidth; bx < camera.x + VIEWPORT_WIDTH + tileWidth; bx += tileWidth) {
            ctx.drawImage(background, bx, by);
        }
    }
    
    for (let enemy of enemies) {
        const screenX = enemy.x - camera.x;
        const screenY = enemy.y - camera.y;
        
        if (screenX + ENEMY_SIZE > 0 && screenX < VIEWPORT_WIDTH &&
            screenY + ENEMY_SIZE > 0 && screenY < VIEWPORT_HEIGHT) {
            
            const directions = {
                'down': { row: 0, frames: 4 },
                'right': { row: 1, frames: 4 },
                'left': { row: 2, frames: 4 },
                'up': { row: 3, frames: 4 }
            };
            
            const anim = directions[enemy.direction];
            const frame = (enemy.animationFrame / 15 | 0) % anim.frames;
            const sourceX = frame * ENEMY_SIZE;
            const sourceY = anim.row * ENEMY_SIZE;
            
            ctx.drawImage(
                enemySprite,
                sourceX, sourceY, ENEMY_SIZE, ENEMY_SIZE,
                enemy.x, enemy.y, ENEMY_SIZE, ENEMY_SIZE
            );
            
            const hpPercent = enemy.hp / enemy.maxHp;
            ctx.fillStyle = '#333';
            ctx.fillRect(enemy.x, enemy.y - 10, ENEMY_SIZE, 6);
            ctx.fillStyle = '#f00';
            ctx.fillRect(enemy.x, enemy.y - 10, ENEMY_SIZE * hpPercent, 6);
        }
    }
    
    for (let bd of blueDevils) {
        const screenX = bd.x - camera.x;
        const screenY = bd.y - camera.y;
        
        if (screenX + BLUE_DEVIL_SIZE > 0 && screenX < VIEWPORT_WIDTH &&
            screenY + BLUE_DEVIL_SIZE > 0 && screenY < VIEWPORT_HEIGHT) {
            
            let row, frames;
            if (bd.direction === 'right') {
                row = 0;
                frames = 4;
            } else if (bd.direction === 'left') {
                row = 1;
                frames = 4;
            } else if (bd.direction === 'up') {
                row = 2;
                frames = 2;
            } else {
                row = 2;
                frames = [2, 3];
            }
            
            let frame;
            if (Array.isArray(frames)) {
                frame = frames[(bd.animationFrame / 15 | 0) % frames.length];
            } else {
                frame = (bd.animationFrame / 15 | 0) % frames;
            }
            const sourceX = frame * BLUE_DEVIL_SIZE;
            const sourceY = row * BLUE_DEVIL_SIZE;
            
            ctx.drawImage(
                blueDevilSprite,
                sourceX, sourceY, BLUE_DEVIL_SIZE, BLUE_DEVIL_SIZE,
                bd.x, bd.y, BLUE_DEVIL_SIZE, BLUE_DEVIL_SIZE
            );
            
            const hpPercent = bd.hp / bd.maxHp;
            ctx.fillStyle = '#333';
            ctx.fillRect(bd.x, bd.y - 10, BLUE_DEVIL_SIZE, 6);
            ctx.fillStyle = '#00f';
            ctx.fillRect(bd.x, bd.y - 10, BLUE_DEVIL_SIZE * hpPercent, 6);
        }
    }
    
    for (let fireball of fireballs) {
        const screenX = fireball.x - camera.x;
        const screenY = fireball.y - camera.y;
        
        if (screenX > -50 && screenX < VIEWPORT_WIDTH + 50 &&
            screenY > -50 && screenY < VIEWPORT_HEIGHT + 50) {
            
            ctx.fillStyle = 'rgba(255, 100, 0, 0.6)';
            ctx.beginPath();
            ctx.arc(fireball.x, fireball.y, FIREBALL_SIZE, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.fillStyle = '#ff6600';
            ctx.beginPath();
            ctx.arc(fireball.x, fireball.y, FIREBALL_SIZE * 0.7, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.fillStyle = '#ffff00';
            ctx.beginPath();
            ctx.arc(fireball.x, fireball.y, FIREBALL_SIZE * 0.4, 0, Math.PI * 2);
            ctx.fill();
        }
    }
    
    for (let laser of lasers) {
        const screenX = laser.x - camera.x;
        const screenY = laser.y - camera.y;
        
        if (screenX > -100 && screenX < VIEWPORT_WIDTH + 100 &&
            screenY > -100 && screenY < VIEWPORT_HEIGHT + 100) {
            
            ctx.save();
            ctx.translate(laser.x, laser.y);
            
            ctx.fillStyle = 'rgba(0, 100, 255, 0.6)';
            ctx.fillStyle = '#0066ff';
            ctx.fillRect(-BLUE_DEVIL_LASER_WIDTH / 2, -BLUE_DEVIL_LASER_HEIGHT / 2, BLUE_DEVIL_LASER_WIDTH, BLUE_DEVIL_LASER_HEIGHT);
            
            ctx.fillStyle = '#00ccff';
            if (laser.direction === 'left' || laser.direction === 'right') {
                ctx.fillRect(-BLUE_DEVIL_LASER_WIDTH / 2 + 2, -BLUE_DEVIL_LASER_HEIGHT / 2 + 2, BLUE_DEVIL_LASER_WIDTH - 4, BLUE_DEVIL_LASER_HEIGHT - 4);
            } else {
                ctx.fillRect(-BLUE_DEVIL_LASER_HEIGHT / 2 + 2, -BLUE_DEVIL_LASER_WIDTH / 2 + 2, BLUE_DEVIL_LASER_HEIGHT - 4, BLUE_DEVIL_LASER_WIDTH - 4);
            }
            
            ctx.restore();
        }
    }
    
    ctx.restore();
    
    const anim = animations[player.direction];
    let frame;
    if (Array.isArray(anim.frames)) {
        frame = anim.frames[player.frameIndex];
    } else {
        frame = player.frameIndex % anim.frames;
    }
    
    const sourceX = frame * SPRITE_SIZE;
    const sourceY = anim.row * SPRITE_SIZE;
    
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.beginPath();
    ctx.ellipse(
        player.x - camera.x + SPRITE_SIZE / 2,
        player.y - camera.y + SPRITE_SIZE - 5,
        SPRITE_SIZE / 2,
        SPRITE_SIZE / 6,
        0, 0, Math.PI * 2
    );
    ctx.fill();
    ctx.restore();
    
    if (player.invincible > 0 && Math.floor(player.invincible / 5) % 2 === 0) {
        ctx.globalAlpha = 0.5;
    }
    
    ctx.drawImage(
        sprite,
        sourceX, sourceY, SPRITE_SIZE, SPRITE_SIZE,
        player.x - camera.x, player.y - camera.y, SPRITE_SIZE, SPRITE_SIZE
    );
    
    ctx.globalAlpha = 1;
    
    for (let bullet of bullets) {
        const screenX = bullet.x - camera.x;
        const screenY = bullet.y - camera.y;
        
        ctx.fillStyle = '#ff0';
        ctx.beginPath();
        ctx.arc(screenX, screenY, BULLET_SIZE/2, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = 'rgba(255, 200, 0, 0.4)';
        ctx.beginPath();
        ctx.arc(screenX, screenY, BULLET_SIZE, 0, Math.PI * 2);
        ctx.fill();
    }
}

function updateInfo() {
    document.getElementById('hpValue').textContent = `${player.hp}/${player.maxHp}`;
    document.getElementById('levelValue').textContent = player.level;
    document.getElementById('atkValue').textContent = player.attack;
    
    const expBar = document.getElementById('expBar');
    if (expBar) {
        expBar.style.width = (player.exp / EXP_PER_LEVEL * 100) + '%';
    }
    const expText = document.getElementById('expText');
    if (expText) {
        expText.textContent = `${player.exp}/${EXP_PER_LEVEL}`;
    }
    const killsText = document.getElementById('killsText');
    if (killsText) {
        killsText.textContent = player.kills;
    }
    const pinkSkullKills = document.getElementById('pinkSkullKills');
    if (pinkSkullKills) {
        pinkSkullKills.textContent = player.kills;
    }
    const blueDevilKills = document.getElementById('blueDevilKills');
    if (blueDevilKills) {
        blueDevilKills.textContent = player.blueDevilKills;
    }
}

canvas.addEventListener('click', (e) => {
    if (gameOver) {
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        if (x >= canvas.width / 2 - 80 && x <= canvas.width / 2 + 80 &&
            y >= canvas.height / 2 + 70 && y <= canvas.height / 2 + 120) {
            resetGame();
        }
    }
});

function gameLoop() {
    update();
    draw();
    updateInfo();
    requestAnimationFrame(gameLoop);
}

sprite.onload = () => {
    initEnemies();
    gameLoop();
};
