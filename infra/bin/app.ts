#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';
import { EcrStack } from '../lib/ecr-stack';
import { EcsClusterStack } from '../lib/ecs-cluster-stack';
import { AlbStack } from '../lib/alb-stack';
import { EcsServiceStack } from '../lib/ecs-service-stack';
import { CloudFrontStack } from '../lib/cloudfront-stack';
import { PortalLambdaStack } from '../lib/portal-lambda-stack';
import { CloudFrontLambdaStack } from '../lib/cloudfront-lambda-stack';
import { GitHubActionsStack } from '../lib/github-actions-stack';
import { service } from '../lib/service';

const app = new cdk.App();

// Environment configuration
// Default to 'dev' to prevent accidental production deployments
const env = app.node.tryGetContext('env') || 'dev';

const allowedEnvironments = ['dev', 'prod'];
if (!allowedEnvironments.includes(env)) {
  throw new Error(`Invalid environment: ${env}. Allowed values: ${allowedEnvironments.join(', ')}`);
}

const environment: string = env;
const envSuffix = environment.charAt(0).toUpperCase() + environment.slice(1);
const account = process.env.CDK_DEFAULT_ACCOUNT;
const region = 'us-east-1';

const { serviceName, stackPrefix, repository } = service;

// Portal ECR Repository Stack（共通）
const ecrStack = new EcrStack(app, `NagiyuPortalEcr${envSuffix}`, {
  env: { account, region },
  environment,
  description: `Portal ECR Repository (${environment})`,
});

if (environment === 'dev') {
  // Dev 環境: Lambda + Function URL + CloudFront
  //
  // 当初の理由は「Dev VPC がシングル AZ で ALB を使えない」だったが、リブトーク
  // 導入時に Dev VPC へ 1b Subnet が追加され 2 AZ 構成になったため、この制約は
  // 既に解消している。
  // 現在 Dev を Lambda のままにしているのは、アクセスの少ない Dev で常時稼働の
  // コストを持たないためであり、AZ 制約の回避ではない。
  const lambdaStack = new PortalLambdaStack(app, `NagiyuPortalLambda${envSuffix}`, {
    env: { account, region },
    environment,
    description: `Portal Lambda Function (${environment})`,
  });
  lambdaStack.addDependency(ecrStack);

  const cloudFrontLambdaStack = new CloudFrontLambdaStack(app, `NagiyuRootCloudFront${envSuffix}`, {
    env: { account, region: 'us-east-1' },
    environment,
    functionUrl: lambdaStack.functionUrl!.url,
    crossRegionReferences: true,
    description: `CloudFront Distribution for nagiyu root domain (${environment})`,
  });
  cloudFrontLambdaStack.addDependency(lambdaStack);
} else {
  // Prod 環境: ALB + ECS + CloudFront
  const ecsClusterStack = new EcsClusterStack(app, `NagiyuRootCluster${envSuffix}`, {
    env: { account, region },
    environment,
    description: `ECS Cluster for nagiyu root domain (${environment})`,
  });

  const albStack = new AlbStack(app, `NagiyuRootAlb${envSuffix}`, {
    env: { account, region },
    environment,
    description: `Application Load Balancer for nagiyu root domain (${environment})`,
  });

  const ecsServiceStack = new EcsServiceStack(app, `NagiyuRootService${envSuffix}`, {
    env: { account, region },
    environment,
    description: `ECS Service for nagiyu root domain (${environment})`,
  });

  const cloudFrontStack = new CloudFrontStack(app, `NagiyuRootCloudFront${envSuffix}`, {
    env: { account, region },
    environment,
    description: `CloudFront Distribution for nagiyu root domain (${environment})`,
  });

  // Explicit stack dependencies (CDK does not detect SSM-based cross-stack dependencies automatically)
  // EcsService reads Cluster SSM and ALB SSM → must wait for both
  ecsServiceStack.addDependency(ecsClusterStack);
  ecsServiceStack.addDependency(albStack);
  // EcsService uses portal ECR image → must wait for ECR
  ecsServiceStack.addDependency(ecrStack);
  // CloudFront reads ALB DNS SSM → must wait for ALB
  cloudFrontStack.addDependency(albStack);
}

// このリポジトリの GitHub Actions 用のロール。ほかのスタックとは独立していて、最初の 1 回は画面から作る
new GitHubActionsStack(app, `${stackPrefix}GitHubActions${envSuffix}`, {
  environment: env as 'dev' | 'prod',
  env: {
    account,
    region: process.env.CDK_DEFAULT_REGION || 'us-east-1',
  },
  description: `${serviceName} GitHub Actions Roles Stack - ${env} (IAM roles for ${repository})`,
});

app.synth();
