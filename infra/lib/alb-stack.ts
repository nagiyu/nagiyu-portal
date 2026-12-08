import * as cdk from 'aws-cdk-lib';
import * as ec2 from 'aws-cdk-lib/aws-ec2';
import * as elbv2 from 'aws-cdk-lib/aws-elasticloadbalancingv2';
import * as ssm from 'aws-cdk-lib/aws-ssm';
import { Construct } from 'constructs';
import { SSM_PARAMETERS, importSharedVpc } from '@nagiyu/infra-common';

const CLOUDFRONT_ORIGIN_FACING_PREFIX_LIST_ID = 'pl-3b927c52';

export interface AlbStackProps extends cdk.StackProps {
  environment: string;
}

export class AlbStack extends cdk.Stack {
  public readonly loadBalancer: elbv2.ApplicationLoadBalancer;
  public readonly targetGroup: elbv2.ApplicationTargetGroup;
  public readonly listener: elbv2.ApplicationListener;

  constructor(scope: Construct, id: string, props: AlbStackProps) {
    super(scope, id, props);

    const { environment } = props;
    const ssmEnvironment = environment as 'dev' | 'prod';

    const { vpc } = importSharedVpc(this, 'ImportedVpc', ssmEnvironment);

    // Create Security Group for ALB
    const albSecurityGroup = new ec2.SecurityGroup(this, 'AlbSecurityGroup', {
      vpc,
      description: 'Security group for ALB (nagiyu root domain)',
      allowAllOutbound: true,
    });

    // 受信は CloudFront のオリジン向けの IP だけに絞り、CloudFront を経由しない直接アクセスを ALB の手前で落とす。
    // PR の CI は AWS の認証なしで合成するため、マネージドプレフィックスリストを名前で引けず、ID を直に持つ。
    // ID はリージョンごとに違い、これは us-east-1 の com.amazonaws.global.cloudfront.origin-facing のもの。
    // ALB は IPv4 だけなので、IPv6 のリストは要らない
    albSecurityGroup.addIngressRule(
      ec2.Peer.prefixList(CLOUDFRONT_ORIGIN_FACING_PREFIX_LIST_ID),
      ec2.Port.tcp(80),
      'Allow HTTP from CloudFront origin-facing servers only'
    );

    // Create Application Load Balancer
    this.loadBalancer = new elbv2.ApplicationLoadBalancer(this, 'RootAlb', {
      vpc,
      internetFacing: true,
      loadBalancerName: `nagiyu-root-alb-${environment}`,
      securityGroup: albSecurityGroup,
      vpcSubnets: {
        subnets: vpc.publicSubnets,
      },
    });

    // Create Target Group
    this.targetGroup = new elbv2.ApplicationTargetGroup(this, 'RootTargetGroup', {
      vpc,
      port: 3000,
      protocol: elbv2.ApplicationProtocol.HTTP,
      targetType: elbv2.TargetType.IP,
      targetGroupName: `nagiyu-root-tg-${environment}`,
      healthCheck: {
        path: '/api/health',
        interval: cdk.Duration.seconds(30),
        timeout: cdk.Duration.seconds(5),
        healthyThresholdCount: 2,
        unhealthyThresholdCount: 2,
        protocol: elbv2.Protocol.HTTP,
      },
      deregistrationDelay: cdk.Duration.seconds(30),
    });

    // Create Listener
    // open の既定 (true) は、セキュリティグループに 0.0.0.0/0 からの受信を足し、上の絞り込みを無効にする
    this.listener = this.loadBalancer.addListener('HttpListener', {
      port: 80,
      protocol: elbv2.ApplicationProtocol.HTTP,
      open: false,
      defaultAction: elbv2.ListenerAction.forward([this.targetGroup]),
    });

    // Add tags
    cdk.Tags.of(this).add('Application', 'nagiyu');
    cdk.Tags.of(this).add('Environment', environment);
    cdk.Tags.of(this).add('ManagedBy', 'CDK');
    cdk.Tags.of(this).add('Component', 'root-domain');

    // Exports
    new cdk.CfnOutput(this, 'AlbDnsName', {
      value: this.loadBalancer.loadBalancerDnsName,
      description: 'ALB DNS name for root domain',
    });

    new cdk.CfnOutput(this, 'AlbArn', {
      value: this.loadBalancer.loadBalancerArn,
      description: 'ALB ARN for root domain',
    });

    new cdk.CfnOutput(this, 'TargetGroupArn', {
      value: this.targetGroup.targetGroupArn,
      description: 'Target Group ARN for root domain',
    });

    new cdk.CfnOutput(this, 'AlbSecurityGroupId', {
      value: albSecurityGroup.securityGroupId,
      description: 'Security Group ID for ALB',
    });

    new ssm.StringParameter(this, 'AlbDnsNameParam', {
      parameterName: SSM_PARAMETERS.ALB_DNS_NAME(ssmEnvironment),
      stringValue: this.loadBalancer.loadBalancerDnsName,
      description: 'ALB DNS name for root domain',
      tier: ssm.ParameterTier.STANDARD,
    });

    new ssm.StringParameter(this, 'AlbArnParam', {
      parameterName: SSM_PARAMETERS.ALB_ARN(ssmEnvironment),
      stringValue: this.loadBalancer.loadBalancerArn,
      description: 'ALB ARN for root domain',
      tier: ssm.ParameterTier.STANDARD,
    });

    new ssm.StringParameter(this, 'TargetGroupArnParam', {
      parameterName: SSM_PARAMETERS.ALB_TARGET_GROUP_ARN(ssmEnvironment),
      stringValue: this.targetGroup.targetGroupArn,
      description: 'Target Group ARN for root domain',
      tier: ssm.ParameterTier.STANDARD,
    });

    new ssm.StringParameter(this, 'AlbSecurityGroupIdParam', {
      parameterName: SSM_PARAMETERS.ALB_SECURITY_GROUP_ID(ssmEnvironment),
      stringValue: albSecurityGroup.securityGroupId,
      description: 'Security Group ID for ALB',
      tier: ssm.ParameterTier.STANDARD,
    });
  }
}
